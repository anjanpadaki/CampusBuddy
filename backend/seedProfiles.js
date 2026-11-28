// Seeds demo students with skill profiles so Explore has data to match on.
// Safe to re-run: existing students keep their skills unless they have none.
// Usage: node seedProfiles.js   (needs MONGO_URI; run after seedAdmin.js / seedData.js)

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');
const Event = require('./models/Event');

const S = (name, level = 'intermediate') => ({ name, level });

const PROFILES = [
  { name: 'Bob Builder', email: 'bob@msrit.edu', department: 'CSE', year: 3,
    bio: 'Full-stack dev who loves shipping hackathon projects.',
    skills: [S('React', 'advanced'), S('Node.js', 'advanced'), S('MongoDB'), S('JavaScript', 'advanced')],
    lookingFor: ['Machine Learning', 'UI/UX Design'] },
  { name: 'Charlie Clark', email: 'charlie@msrit.edu', department: 'AIML', year: 3,
    bio: 'Into deep learning and computer vision research.',
    skills: [S('Python', 'advanced'), S('PyTorch', 'advanced'), S('Machine Learning', 'advanced'), S('Computer Vision')],
    lookingFor: ['React', 'Docker'] },
  { name: 'Diana Prince', email: 'diana@msrit.edu', department: 'ISE', year: 2,
    bio: 'Product designer. Figma all day.',
    skills: [S('Figma', 'advanced'), S('UI/UX Design', 'advanced'), S('HTML'), S('CSS')],
    lookingFor: ['React', 'Node.js'] },
  { name: 'Ethan Hunt', email: 'ethan@msrit.edu', department: 'CSE', year: 4,
    bio: 'CTF player and security enthusiast.',
    skills: [S('Cybersecurity', 'advanced'), S('Linux', 'advanced'), S('Penetration Testing'), S('Python')],
    lookingFor: ['Cryptography'] },
  { name: 'Farah Khan', email: 'farah@msrit.edu', department: 'CSE', year: 2,
    bio: 'Frontend developer learning TypeScript.',
    skills: [S('React'), S('TypeScript', 'beginner'), S('Tailwind CSS'), S('JavaScript')],
    lookingFor: ['Node.js', 'Figma'] },
  { name: 'Gaurav Iyer', email: 'gaurav@msrit.edu', department: 'ECE', year: 3,
    bio: 'Embedded systems and robotics.',
    skills: [S('Arduino', 'advanced'), S('Embedded Systems'), S('C', 'advanced'), S('IoT')],
    lookingFor: ['Python', 'Machine Learning'] },
  { name: 'Hema Reddy', email: 'hema@msrit.edu', department: 'CSE', year: 4,
    bio: 'DevOps and cloud. Kubernetes is my happy place.',
    skills: [S('Docker', 'advanced'), S('Kubernetes'), S('AWS'), S('CI/CD', 'advanced'), S('Linux')],
    lookingFor: ['React'] },
  { name: 'Ishaan Verma', email: 'ishaan@msrit.edu', department: 'AIML', year: 2,
    bio: 'Data analysis and NLP projects.',
    skills: [S('Python'), S('Pandas', 'advanced'), S('NLP'), S('Data Visualization')],
    lookingFor: ['Deep Learning', 'Flask'] },
  { name: 'Jaya Menon', email: 'jaya@msrit.edu', department: 'ISE', year: 3,
    bio: 'Mobile apps with Flutter.',
    skills: [S('Flutter', 'advanced'), S('Dart', 'advanced'), S('Firebase'), S('Android', 'beginner')],
    lookingFor: ['UI/UX Design', 'Node.js'] },
  { name: 'Karan Shah', email: 'karan@msrit.edu', department: 'CSE', year: 1,
    bio: 'Competitive programmer.',
    skills: [S('C++', 'advanced'), S('Data Structures', 'advanced'), S('Algorithms', 'advanced')],
    lookingFor: ['React', 'Python'] },

  // interestedIn: event names from seedEvents.js; the interest is added if that event exists.
  { name: 'Aditya Rao', email: 'aditya@msrit.edu', department: 'CSE', year: 3,
    bio: 'Backend engineer who enjoys designing APIs.',
    skills: [S('Node.js', 'advanced'), S('Express'), S('PostgreSQL'), S('Docker')],
    lookingFor: ['React', 'UI/UX Design'],
    interestedIn: ['Smart India Hackathon – Internal Round', 'Docker & Kubernetes Hands-on'] },
  { name: 'Sneha Kulkarni', email: 'sneha@msrit.edu', department: 'AIML', year: 4,
    bio: 'ML engineer working on recommendation systems.',
    skills: [S('Python', 'advanced'), S('TensorFlow', 'advanced'), S('Machine Learning', 'advanced'), S('SQL')],
    lookingFor: ['React', 'Cloud'],
    interestedIn: ['Data Science Datathon', 'Machine Learning Bootcamp'] },
  { name: 'Vikram Nair', email: 'vikram@msrit.edu', department: 'ECE', year: 2,
    bio: 'Building drones and line-following robots.',
    skills: [S('Raspberry Pi'), S('IoT', 'advanced'), S('C'), S('Python', 'beginner')],
    lookingFor: ['Machine Learning', 'Computer Vision'],
    interestedIn: ['IoT & Robotics Expo'] },
  { name: 'Meera Joshi', email: 'meera@msrit.edu', department: 'ISE', year: 3,
    bio: 'UI designer who also writes frontend code.',
    skills: [S('Figma', 'advanced'), S('UI/UX Design'), S('React'), S('CSS', 'advanced')],
    lookingFor: ['Node.js', 'MongoDB'],
    interestedIn: ['UI/UX Design Hackathon', 'Web Dev Sprint: Build with React'] },
  { name: 'Arjun Pillai', email: 'arjun@msrit.edu', department: 'CSE', year: 4,
    bio: 'Security researcher. Bug bounties on weekends.',
    skills: [S('Cybersecurity', 'advanced'), S('Web Security', 'advanced'), S('Python'), S('Networking')],
    lookingFor: ['Reverse Engineering', 'Go'],
    interestedIn: ['Cyber Security CTF Challenge'] },
  { name: 'Pooja Hegde', email: 'pooja@msrit.edu', department: 'CSE', year: 2,
    bio: 'Learning full-stack development one project at a time.',
    skills: [S('JavaScript'), S('React', 'beginner'), S('HTML', 'advanced'), S('CSS')],
    lookingFor: ['Node.js', 'MongoDB'],
    interestedIn: ['Web Dev Sprint: Build with React', 'Competitive Coding Contest'] },
  { name: 'Rahul Bhat', email: 'rahul@msrit.edu', department: 'AIML', year: 3,
    bio: 'NLP and large language model experiments.',
    skills: [S('Python', 'advanced'), S('NLP', 'advanced'), S('PyTorch'), S('Hugging Face')],
    lookingFor: ['React', 'Flask'],
    interestedIn: ['Machine Learning Bootcamp', 'Smart India Hackathon – Internal Round'] },
  { name: 'Divya Srinivas', email: 'divya@msrit.edu', department: 'ISE', year: 4,
    bio: 'Cloud architect in the making. AWS certified.',
    skills: [S('AWS', 'advanced'), S('Terraform'), S('Linux'), S('CI/CD')],
    lookingFor: ['Python', 'Kubernetes'],
    interestedIn: ['Docker & Kubernetes Hands-on'] },
  { name: 'Nikhil Gowda', email: 'nikhil@msrit.edu', department: 'CSE', year: 1,
    bio: 'First-year who loves problem solving and Java.',
    skills: [S('Java'), S('Data Structures'), S('Algorithms', 'beginner')],
    lookingFor: ['C++', 'Python'],
    interestedIn: ['Competitive Coding Contest'] },
  { name: 'Ritika Das', email: 'ritika@msrit.edu', department: 'AIML', year: 2,
    bio: 'Data storyteller. Dashboards and visualisations.',
    skills: [S('Python'), S('Pandas'), S('Data Visualization', 'advanced'), S('Power BI')],
    lookingFor: ['Machine Learning', 'SQL'],
    interestedIn: ['Data Science Datathon'] },
  { name: 'Siddharth Menon', email: 'siddharth@msrit.edu', department: 'CSE', year: 3,
    bio: 'Android developer. Kotlin fan.',
    skills: [S('Kotlin', 'advanced'), S('Android', 'advanced'), S('Firebase'), S('Java')],
    lookingFor: ['UI/UX Design', 'Node.js'],
    interestedIn: ['Flutter App Development Workshop'] },
  { name: 'Ananya Iyer', email: 'ananya.iyer@msrit.edu', department: 'ECE', year: 4,
    bio: 'VLSI and embedded systems.',
    skills: [S('Verilog', 'advanced'), S('Embedded Systems', 'advanced'), S('C'), S('MATLAB')],
    lookingFor: ['IoT', 'Python'],
    interestedIn: ['IoT & Robotics Expo'] },
  { name: 'Kabir Malhotra', email: 'kabir@msrit.edu', department: 'CSE', year: 2,
    bio: 'Game developer. Unity and C#.',
    skills: [S('Unity', 'advanced'), S('C#', 'advanced'), S('Blender', 'beginner')],
    lookingFor: ['UI/UX Design', 'Figma'],
    interestedIn: ['UI/UX Design Hackathon'] },
  { name: 'Tanvi Shetty', email: 'tanvi@msrit.edu', department: 'ISE', year: 3,
    bio: 'Full-stack developer who loves Next.js.',
    skills: [S('React', 'advanced'), S('Next.js'), S('Node.js'), S('TypeScript')],
    lookingFor: ['Docker', 'Machine Learning'],
    interestedIn: ['Smart India Hackathon – Internal Round', 'Web Dev Sprint: Build with React'] },
  { name: 'Yash Agarwal', email: 'yash@msrit.edu', department: 'CSE', year: 4,
    bio: 'Blockchain and distributed systems.',
    skills: [S('Solidity'), S('Go', 'advanced'), S('Distributed Systems'), S('Cryptography')],
    lookingFor: ['React', 'Cybersecurity'],
    interestedIn: ['Cyber Security CTF Challenge', 'Smart India Hackathon – Internal Round'] }
];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB');
  const password = await bcrypt.hash('student123', await bcrypt.genSalt(10));

  for (const p of PROFILES) {
    let user = await User.findOne({ email: p.email });
    if (!user) {
      user = new User({ name: p.name, email: p.email, password, role: 'student' });
      console.log(`Created student: ${p.name}`);
    }
    if (!user.profile?.skills?.length) {
      user.profile = { bio: p.bio, department: p.department, year: p.year, skills: p.skills, lookingFor: p.lookingFor };
      await user.save();
      console.log(`Seeded profile for ${p.name}`);
    }

    // Mark interest in seeded events that exist; skip ones already marked.
    for (const eventName of p.interestedIn || []) {
      const event = await Event.findOne({ eventName }).select('_id');
      if (!event) continue;
      await User.updateOne(
        { _id: user._id, 'interests.eventId': { $ne: event._id } },
        { $push: { interests: { eventId: event._id, hasTeam: false, teamName: '' } } }
      );
    }
  }

  await mongoose.disconnect();
  console.log('🌱 Profile seeding done. All demo students use password: student123');
};

run().catch((err) => {
  console.error('❌ Seeding failed:', err.message);
  process.exit(1);
});
