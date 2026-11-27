// Seeds a varied set of upcoming events (dates relative to today) and marks a
// few demo students as interested, so Explore has data to rank and match on.
// Safe to re-run: events are matched by name and only created if missing.
// Usage: node seedEvents.js   (needs MONGO_URI; run after seedAdmin.js)

const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');
const Event = require('./models/Event');

const DAY = 24 * 60 * 60 * 1000;
const at = (daysFromNow, hour = 10) => {
  const d = new Date(Date.now() + daysFromNow * DAY);
  d.setHours(hour, 0, 0, 0);
  return d;
};

// interested: demo student emails to mark as interested ([email, hasTeam, teamName])
const EVENTS = [
  { eventName: 'Smart India Hackathon – Internal Round', type: 'Technical', days: 6, location: 'CS Block, Lab 1',
    interested: [['bob@msrit.edu', false], ['charlie@msrit.edu', false], ['diana@msrit.edu', false], ['farah@msrit.edu', true, 'Pixel Pushers']] },
  { eventName: 'Machine Learning Bootcamp', type: 'Workshop', days: 9, location: 'AIML Dept, Seminar Hall',
    interested: [['charlie@msrit.edu', false], ['ishaan@msrit.edu', false], ['gaurav@msrit.edu', false]] },
  { eventName: 'Web Dev Sprint: Build with React', type: 'Workshop', days: 11, location: 'Seminar Hall A',
    interested: [['bob@msrit.edu', false], ['farah@msrit.edu', false], ['karan@msrit.edu', false]] },
  { eventName: 'Cyber Security CTF Challenge', type: 'Technical', days: 14, location: 'Networking Lab',
    interested: [['ethan@msrit.edu', false], ['hema@msrit.edu', false]] },
  { eventName: 'Flutter App Development Workshop', type: 'Workshop', days: 16, location: 'ISE Dept, Lab 3',
    interested: [['jaya@msrit.edu', false], ['diana@msrit.edu', false]] },
  { eventName: 'Competitive Coding Contest', type: 'Technical', days: 18, location: 'CS Block, Lab 2',
    interested: [['karan@msrit.edu', false], ['bob@msrit.edu', false]] },
  { eventName: 'Docker & Kubernetes Hands-on', type: 'Workshop', days: 21, location: 'Cloud Lab',
    interested: [['hema@msrit.edu', true, 'Ops Squad'], ['ethan@msrit.edu', false]] },
  { eventName: 'UI/UX Design Hackathon', type: 'Technical', days: 24, location: 'Design Studio',
    interested: [['diana@msrit.edu', false], ['farah@msrit.edu', false], ['jaya@msrit.edu', false]] },
  { eventName: 'IoT & Robotics Expo', type: 'Technical', days: 28, location: 'ECE Dept, Main Lab',
    interested: [['gaurav@msrit.edu', false], ['karan@msrit.edu', false]] },
  { eventName: 'Data Science Datathon', type: 'Technical', days: 32, location: 'AIML Dept, Lab 2',
    interested: [['ishaan@msrit.edu', false], ['charlie@msrit.edu', true, 'Gradient Descenders']] },
  { eventName: 'Inter-Department Cricket Tournament', type: 'Sports', days: 12, location: 'Campus Ground',
    interested: [['bob@msrit.edu', true, 'CSE Strikers'], ['ethan@msrit.edu', true, 'CSE Strikers'], ['gaurav@msrit.edu', false]] },
  { eventName: 'Basketball 3v3 Showdown', type: 'Sports', days: 20, location: 'Indoor Sports Complex',
    interested: [['hema@msrit.edu', false], ['karan@msrit.edu', false]] },
  { eventName: 'Battle of the Bands', type: 'Cultural', days: 26, location: 'Open Air Theatre',
    interested: [['jaya@msrit.edu', false], ['ishaan@msrit.edu', false]] },
  { eventName: 'Photography Walk & Contest', type: 'Cultural', days: 35, location: 'Main Gate',
    interested: [['diana@msrit.edu', false]] },
  { eventName: 'Utsav – Annual Cultural Fest', type: 'Cultural', days: 45, location: 'Main Auditorium',
    interested: [['bob@msrit.edu', false], ['diana@msrit.edu', false], ['jaya@msrit.edu', false], ['farah@msrit.edu', false]] }
];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB');

  const admin = await User.findOne({ role: 'admin' });
  if (!admin) throw new Error('Admin user not found. Run seedAdmin.js first.');

  for (const e of EVENTS) {
    let event = await Event.findOne({ eventName: e.eventName });
    if (event) {
      console.log(`Skipped (exists): ${e.eventName}`);
      continue;
    }
    event = await Event.create({
      eventName: e.eventName, type: e.type, date: at(e.days), location: e.location, createdBy: admin._id
    });
    console.log(`Created: ${e.eventName} (${event.date.toDateString()})`);

    for (const [email, hasTeam, teamName = ''] of e.interested) {
      await User.updateOne(
        { email, role: 'student', 'interests.eventId': { $ne: event._id } },
        { $push: { interests: { eventId: event._id, hasTeam, teamName: hasTeam ? teamName : '' } } }
      );
    }
  }

  await mongoose.disconnect();
  console.log('🌱 Event seeding done.');
};

run().catch((err) => {
  console.error('❌ Seeding failed:', err.message);
  process.exit(1);
});
