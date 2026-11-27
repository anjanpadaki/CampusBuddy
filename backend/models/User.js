const mongoose = require('mongoose');

const interestSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  hasTeam: { type: Boolean, default: false },
  teamName: { type: String, trim: true, default: '' }
});

const SKILL_LEVELS = ['beginner', 'intermediate', 'advanced'];

const skillSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  level: { type: String, enum: SKILL_LEVELS, default: 'intermediate' }
}, { _id: false });

const profileSchema = new mongoose.Schema({
  bio: { type: String, trim: true, maxlength: 500, default: '' },
  department: { type: String, trim: true, maxlength: 80, default: '' },
  year: { type: Number, min: 1, max: 5, default: null },
  skills: { type: [skillSchema], default: [] },
  lookingFor: { type: [{ type: String, trim: true, maxlength: 60 }], default: [] },
  github: { type: String, trim: true, maxlength: 200, default: '' },
  linkedin: { type: String, trim: true, maxlength: 200, default: '' }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'admin'], default: 'student' },
  interests: [interestSchema],
  profile: { type: profileSchema, default: () => ({}) }
}, { timestamps: true });

userSchema.statics.SKILL_LEVELS = SKILL_LEVELS;

module.exports = mongoose.model('User', userSchema);
