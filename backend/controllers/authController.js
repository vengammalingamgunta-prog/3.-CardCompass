const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

const formatUser = (user) => ({
  id: user._id,
  fullName: user.fullName,
  email: user.email,
  preferences: user.preferences,
  savedCards: user.savedCards || [],
  compareCards: user.compareCards || [],
});

// Creates a fresh isolated visitor session whenever a new browser/user opens the website
exports.autoSession = async (req, res, next) => {
  try {
    const suffix = `${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const user = await User.create({
      fullName: 'CardCompass User',
      email: `visitor_${suffix}@cardcompass.local`,
      authProvider: 'google',
      lastLoginAt: new Date(),
    });

    const token = generateToken(user._id);
    res.json({ success: true, token, user: formatUser(user) });
  } catch (error) { next(error); }
};
