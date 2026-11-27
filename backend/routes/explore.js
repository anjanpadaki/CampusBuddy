const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { auth } = require('../middleware/auth');
const User = require('../models/User');
const Event = require('../models/Event');
const { matchStudents, recommendEvents } = require('../services/mlClient');

// @route   GET /api/explore/events
// @desc    Upcoming events, ranked for the current student by skill relevance
// @access  Private
router.get('/events', auth, async (req, res) => {
  try {
    const [user, events] = await Promise.all([
      User.findById(req.user.id).select('profile interests'),
      Event.find({ date: { $gte: new Date() } }).sort({ date: 1 }).lean()
    ]);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const counts = await User.aggregate([
      { $match: { role: 'student', 'interests.eventId': { $in: events.map((e) => e._id) } } },
      { $unwind: '$interests' },
      { $group: { _id: '$interests.eventId', count: { $sum: 1 } } }
    ]);
    const countById = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));

    const recs = await recommendEvents(user, events);
    const recById = Object.fromEntries(recs.map((r) => [r.id, r]));
    const mine = new Set(user.interests.map((i) => String(i.eventId)));

    res.json(events.map((e) => {
      const rec = recById[String(e._id)];
      return {
        ...e,
        interestedCount: countById[String(e._id)] || 0,
        isInterested: mine.has(String(e._id)),
        relevance: rec ? rec.score : 0,
        matchedCategories: rec ? rec.matchedCategories : []
      };
    }));
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/explore/students?mode=similar|complementary&eventId=&limit=
// @desc    AI-ranked students with similar or complementary skills. If eventId is
//          given, only students interested in that event are considered.
// @access  Private
router.get('/students', auth, async (req, res) => {
  const mode = req.query.mode === 'complementary' ? 'complementary' : 'similar';
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);
  const { eventId } = req.query;
  if (eventId && !mongoose.isValidObjectId(eventId)) {
    return res.status(400).json({ message: 'Invalid event id' });
  }

  try {
    const user = await User.findById(req.user.id).select('name profile');
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!user.profile?.skills?.length) {
      return res.json({ mode, engine: null, needsProfile: true, matches: [] });
    }

    const filter = { role: 'student', _id: { $ne: user._id }, 'profile.skills.0': { $exists: true } };
    if (eventId) filter['interests.eventId'] = eventId;
    const candidates = await User.find(filter).select('name email profile interests').lean();

    const { engine, matches } = await matchStudents(user, candidates, mode, limit);
    const byId = Object.fromEntries(candidates.map((c) => [String(c._id), c]));

    res.json({
      mode,
      engine,
      needsProfile: false,
      matches: matches
        .filter((m) => byId[m.id])
        .map((m) => {
          const c = byId[m.id];
          const interest = eventId && c.interests.find((i) => String(i.eventId) === eventId);
          return {
            ...m,
            name: c.name,
            email: c.email,
            department: c.profile?.department || '',
            year: c.profile?.year || null,
            bio: c.profile?.bio || '',
            skills: c.profile?.skills || [],
            github: c.profile?.github || '',
            linkedin: c.profile?.linkedin || '',
            hasTeam: interest ? interest.hasTeam : undefined
          };
        })
    });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
