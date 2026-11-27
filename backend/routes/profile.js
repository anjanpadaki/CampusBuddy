const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const User = require('../models/User');

const PUBLIC_FIELDS = 'name email role profile';

const isHttpUrl = (value) => {
  if (!value) return true;
  try {
    const url = new URL(value);
    // Block javascript:/data: links, which would be an XSS vector when rendered as <a href>.
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
};

const dedupeSkills = (skills) => {
  const seen = new Map();
  for (const s of skills) {
    const key = s.name.trim().toLowerCase();
    if (key && !seen.has(key)) seen.set(key, { name: s.name.trim(), level: s.level || 'intermediate' });
  }
  return [...seen.values()];
};

// @route   GET /api/profile/me
// @desc    Get the logged-in user's profile
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(PUBLIC_FIELDS);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/profile/me
// @desc    Update the logged-in user's profile (bio, skills, etc.)
// @access  Private
router.put(
  '/me',
  auth,
  [
    body('bio').optional().isString().isLength({ max: 500 }).withMessage('Bio must be at most 500 characters'),
    body('department').optional().isString().isLength({ max: 80 }),
    body('year').optional({ values: 'null' }).isInt({ min: 1, max: 5 }).withMessage('Year must be between 1 and 5'),
    body('skills').optional().isArray({ max: 30 }).withMessage('You can add at most 30 skills'),
    body('skills.*.name').isString().trim().notEmpty().isLength({ max: 60 }).withMessage('Skill names must be 1-60 characters'),
    body('skills.*.level').optional().isIn(User.SKILL_LEVELS).withMessage('Invalid skill level'),
    body('lookingFor').optional().isArray({ max: 15 }).withMessage('At most 15 "looking for" skills'),
    body('lookingFor.*').isString().trim().notEmpty().isLength({ max: 60 }),
    body('github').optional().isString().custom(isHttpUrl).withMessage('GitHub must be an http(s) URL'),
    body('linkedin').optional().isString().custom(isHttpUrl).withMessage('LinkedIn must be an http(s) URL')
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const user = await User.findById(req.user.id);
      if (!user) return res.status(404).json({ message: 'User not found' });

      const { bio, department, year, skills, lookingFor, github, linkedin } = req.body;
      const profile = user.profile || {};
      if (bio !== undefined) profile.bio = bio;
      if (department !== undefined) profile.department = department;
      if (year !== undefined) profile.year = year;
      if (skills !== undefined) profile.skills = dedupeSkills(skills);
      if (lookingFor !== undefined) profile.lookingFor = [...new Set(lookingFor.map((s) => s.trim()))];
      if (github !== undefined) profile.github = github;
      if (linkedin !== undefined) profile.linkedin = linkedin;
      user.profile = profile;

      await user.save();
      res.json(await User.findById(user._id).select(PUBLIC_FIELDS));
    } catch (err) {
      console.error(err.message);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

// @route   GET /api/profile/:userId
// @desc    View another student's profile
// @access  Private
router.get('/:userId', auth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.userId)) {
    return res.status(400).json({ message: 'Invalid user id' });
  }
  try {
    const user = await User.findOne({ _id: req.params.userId, role: 'student' }).select(PUBLIC_FIELDS);
    if (!user) return res.status(404).json({ message: 'Student not found' });
    res.json(user);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
