// Seeds demo students with skill profiles so Explore has data to match on.
// Safe to re-run: existing students keep their skills unless they have none.
// Usage: node seedProfiles.js   (needs MONGO_URI; run after seedAdmin.js / seedData.js)

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config();

const User = require('./models/User');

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
    lookingFor: ['React', 'Python'] }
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
  }

  await mongoose.disconnect();
  console.log('🌱 Profile seeding done. All demo students use password: student123');
};

run().catch((err) => {
  console.error('❌ Seeding failed:', err.message);
  process.exit(1);
});
