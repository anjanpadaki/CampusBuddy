// Autocomplete suggestions for the profile skill inputs. Students can still type
// any skill; the ML service normalises common aliases (e.g. "ReactJS" -> "react").
export const SKILL_SUGGESTIONS = [
  'HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Vue', 'Angular', 'Next.js', 'Tailwind CSS',
  'Node.js', 'Express', 'Django', 'Flask', 'FastAPI', 'Spring Boot', 'Java', 'Go', 'Rust', 'PHP',
  'REST API', 'GraphQL', 'MongoDB', 'SQL', 'MySQL', 'PostgreSQL', 'Redis', 'Firebase',
  'Android', 'Kotlin', 'Swift', 'Flutter', 'React Native',
  'Python', 'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'Scikit-learn', 'NLP',
  'Computer Vision', 'LLMs', 'Generative AI', 'Data Analysis', 'Pandas', 'NumPy', 'Statistics',
  'Data Visualization', 'Power BI', 'Tableau', 'Excel',
  'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'CI/CD', 'Linux', 'Terraform', 'Git', 'GitHub Actions',
  'Cybersecurity', 'Ethical Hacking', 'Network Security', 'Cryptography', 'Penetration Testing', 'CTF', 'DevSecOps',
  'UI/UX Design', 'Figma', 'Graphic Design', 'Adobe Photoshop', 'Video Editing', 'Blender', 'Canva',
  'Arduino', 'Raspberry Pi', 'IoT', 'Embedded Systems', 'C', 'Verilog', 'Robotics', 'MATLAB',
  'C++', 'Data Structures', 'Algorithms', 'Competitive Programming', 'OOP',
  'Project Management', 'Public Speaking', 'Leadership', 'Content Writing', 'Marketing',
  'Event Management', 'Photography', 'Music', 'Dance'
];

export const SKILL_LEVELS = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' }
];
