const jwt = require('jsonwebtoken');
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

exports.autoSession = async (req, res, next) => {
  try {
    let user = await User.findOne()
      .sort({ lastLoginAt: -1, updatedAt: -1 })
      .populate('savedCards')
      .populate('compareCards');

    if (!user) {
      user = await User.create({
        fullName: 'CardCompass User',
        email: 'user@cardcompass.local',
        authProvider: 'google',
        lastLoginAt: new Date(),
      });
    }

    const token = generateToken(user._id);
    res.json({ success: true, token, user: formatUser(user) });
  } catch (error) { next(error); }
};
