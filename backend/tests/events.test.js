// Route tests for team status, winners and past events.
// The User and Event models are mocked, so no database is needed.
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

jest.mock('../models/User', () => ({
  findById: jest.fn(),
  find: jest.fn(),
  countDocuments: jest.fn()
}));
jest.mock('../models/Event', () => ({
  findById: jest.fn(),
  find: jest.fn()
}));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../server');
const User = require('../models/User');
const Event = require('../models/Event');

const oid = () => new mongoose.Types.ObjectId().toString();
const tokenFor = (role) =>
  jwt.sign({ id: oid(), role }, process.env.JWT_SECRET, { expiresIn: '1h' });
const studentToken = tokenFor('student');
const adminToken = tokenFor('admin');

const PAST = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
const FUTURE = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

// A populated winner as Mongoose would return it, including private fields
// that must never reach the client.
const populatedWinner = (id, name, eventId, teamName) => ({
  _id: id,
  name,
  email: `${name.toLowerCase()}@example.com`,
  interests: [
    { eventId, hasTeam: !!teamName, teamName: teamName || '' },
    { eventId: oid(), hasTeam: true, teamName: 'Secret other team' }
  ]
});

afterEach(() => jest.clearAllMocks());

describe('POST /api/events/team-status/:eventId', () => {
  const eventId = oid();
  let interest;
  let user;

  beforeEach(() => {
    interest = { eventId, hasTeam: true, teamName: 'Byte Me' };
    user = { interests: [interest], save: jest.fn().mockResolvedValue() };
    User.findById.mockResolvedValue(user);
  });

  const post = (body) =>
    request(app)
      .post(`/api/events/team-status/${eventId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send(body);

  it('keeps the saved team name when hasTeam is sent without a teamName', async () => {
    const res = await post({ hasTeam: true });
    expect(res.statusCode).toBe(200);
    expect(res.body.teamName).toBe('Byte Me');
    expect(interest.teamName).toBe('Byte Me');
    expect(user.save).toHaveBeenCalled();
  });

  it('stores a new trimmed team name', async () => {
    const res = await post({ hasTeam: true, teamName: '  Null Pointers  ' });
    expect(res.statusCode).toBe(200);
    expect(interest.teamName).toBe('Null Pointers');
  });

  it('clears the team name when switching to looking for a team', async () => {
    const res = await post({ hasTeam: false, teamName: 'ignored' });
    expect(res.statusCode).toBe(200);
    expect(interest.hasTeam).toBe(false);
    expect(interest.teamName).toBe('');
  });

  it.each([
    ['an object', { a: 1 }],
    ['an array', ['x']],
    ['longer than 60 characters', 'a'.repeat(61)]
  ])('rejects a teamName that is %s with 400', async (_label, teamName) => {
    const res = await post({ hasTeam: true, teamName });
    expect(res.statusCode).toBe(400);
    expect(User.findById).not.toHaveBeenCalled();
  });

  it('rejects a non-boolean hasTeam', async () => {
    const res = await post({ hasTeam: 'yes' });
    expect(res.statusCode).toBe(400);
  });
});

describe('PUT /api/events/:eventId/winners', () => {
  const eventId = oid();
  let event;

  const makeEvent = ({ date = PAST, winners = {} } = {}) => {
    const ev = {
      _id: eventId,
      eventName: 'AI Hackathon',
      date,
      winners: { firstPlace: null, secondPlace: null, thirdPlace: null, ...winners },
      save: jest.fn().mockResolvedValue(),
      populated: {},
      // Simulate populate by swapping IDs for full user documents.
      populate: jest.fn().mockImplementation(async () => {
        for (const place of ['firstPlace', 'secondPlace', 'thirdPlace']) {
          const id = ev.winners[place];
          ev.populated[place] = id ? populatedWinner(id, `User${place}`, eventId, `Team ${place}`) : null;
        }
        return ev;
      }),
      toObject: () => ({ _id: ev._id, eventName: ev.eventName, date: ev.date, winners: ev.populated })
    };
    return ev;
  };

  beforeEach(() => {
    event = makeEvent();
    Event.findById.mockResolvedValue(event);
    User.countDocuments.mockResolvedValue(0);
  });

  const put = (body, token = adminToken) =>
    request(app)
      .put(`/api/events/${eventId}/winners`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  it('is admin only', async () => {
    const res = await put({ firstPlace: oid() }, studentToken);
    expect(res.statusCode).toBe(403);
  });

  it('rejects winners for an upcoming event', async () => {
    Event.findById.mockResolvedValue(makeEvent({ date: FUTURE }));
    const res = await put({ firstPlace: oid() });
    expect(res.statusCode).toBe(400);
  });

  it.each([
    ['a malformed ID', 'abc'],
    ['an object', { $ne: null }],
    ['a number', 12345]
  ])('rejects %s with 400 instead of 500', async (_label, value) => {
    const res = await put({ firstPlace: value });
    expect(res.statusCode).toBe(400);
    expect(event.save).not.toHaveBeenCalled();
  });

  it('rejects the same student in more than one place', async () => {
    const id = oid();
    const res = await put({ firstPlace: id, secondPlace: id });
    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/different/i);
    expect(event.save).not.toHaveBeenCalled();
  });

  it('rejects winners who are not students interested in the event', async () => {
    const a = oid();
    const b = oid();
    User.countDocuments.mockResolvedValue(1); // only one of the two is eligible
    const res = await put({ firstPlace: a, secondPlace: b });
    expect(res.statusCode).toBe(400);
    expect(User.countDocuments).toHaveBeenCalledWith({
      _id: { $in: [a, b] },
      role: 'student',
      'interests.eventId': eventId
    });
    expect(event.save).not.toHaveBeenCalled();
  });

  it('saves eligible winners and returns only public winner fields', async () => {
    const a = oid();
    const b = oid();
    User.countDocuments.mockResolvedValue(2);
    const res = await put({ firstPlace: a, secondPlace: b, thirdPlace: '' });

    expect(res.statusCode).toBe(200);
    expect(event.save).toHaveBeenCalled();
    expect(event.winners).toEqual({ firstPlace: a, secondPlace: b, thirdPlace: null });
    expect(res.body.winners.firstPlace).toEqual({ _id: a, name: 'UserfirstPlace', teamName: 'Team firstPlace' });
    expect(res.body.winners.thirdPlace).toBeNull();
    expect(JSON.stringify(res.body)).not.toMatch(/example\.com|Secret other team|interests/);
  });

  it('keeps an already-saved winner without re-checking eligibility', async () => {
    const existing = oid();
    event = makeEvent({ winners: { firstPlace: new mongoose.Types.ObjectId(existing) } });
    Event.findById.mockResolvedValue(event);

    const res = await put({ firstPlace: existing });
    expect(res.statusCode).toBe(200);
    expect(User.countDocuments).not.toHaveBeenCalled();
  });

  it('only checks eligibility for winners that changed', async () => {
    const existing = oid();
    const added = oid();
    event = makeEvent({ winners: { firstPlace: new mongoose.Types.ObjectId(existing) } });
    Event.findById.mockResolvedValue(event);
    User.countDocuments.mockResolvedValue(1);

    const res = await put({ firstPlace: existing, secondPlace: added });
    expect(res.statusCode).toBe(200);
    expect(User.countDocuments).toHaveBeenCalledWith(
      expect.objectContaining({ _id: { $in: [added] } })
    );
  });
});

describe('GET /api/events/past', () => {
  it('returns each winner as id, name and team name for that event only', async () => {
    const eventId = new mongoose.Types.ObjectId();
    const winnerId = oid();
    const doc = {
      toObject: () => ({
        _id: eventId,
        eventName: 'AI Hackathon',
        winners: {
          firstPlace: populatedWinner(winnerId, 'Asha', eventId, 'Byte Me'),
          secondPlace: populatedWinner(oid(), 'Ravi', eventId, ''),
          thirdPlace: null
        }
      })
    };
    // Query chain: find().sort().populate()... then await.
    const query = {
      sort: jest.fn().mockReturnThis(),
      populate: jest.fn().mockReturnThis(),
      then: (resolve, reject) => Promise.resolve([doc]).then(resolve, reject)
    };
    Event.find.mockReturnValue(query);

    const res = await request(app)
      .get('/api/events/past')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.statusCode).toBe(200);
    const { winners } = res.body[0];
    expect(winners.firstPlace).toEqual({ _id: winnerId, name: 'Asha', teamName: 'Byte Me' });
    expect(winners.secondPlace.teamName).toBe('');
    expect(winners.thirdPlace).toBeNull();
    expect(JSON.stringify(res.body)).not.toMatch(/example\.com|Secret other team|interests/);

    // Winner populates must not select email.
    const winnerPopulates = query.populate.mock.calls.filter(([path]) => path.startsWith('winners.'));
    expect(winnerPopulates).toHaveLength(3);
    winnerPopulates.forEach(([, select]) => expect(select).not.toMatch(/email/));
  });
});
