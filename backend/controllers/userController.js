const User = require('../models/User');

const formatUser = (user) => ({
  id: user._id,
  fullName: user.fullName,
  email: user.email,
  preferences: user.preferences,
  savedCards: user.savedCards || [],
  compareCards: user.compareCards || [],
});

exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('savedCards').populate('compareCards');
    res.json({ success: true, user: formatUser(user) });
  } catch (error) { next(error); }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { fullName, preferences } = req.body;
    const updates = {};
    if (fullName && fullName.trim().length >= 2) updates.fullName = fullName.trim();
    if (preferences && typeof preferences === 'object') updates.preferences = { ...req.user.preferences.toObject(), ...preferences };
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true })
      .populate('savedCards')
      .populate('compareCards');
    res.json({ success: true, user: formatUser(user) });
  } catch (error) { next(error); }
};

exports.getSavedCards = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate('savedCards');
    res.json({ success: true, savedCards: user.savedCards || [] });
  } catch (error) { next(error); }
};

exports.toggleSavedCard = async (req, res, next) => {
  try {
    const { cardId } = req.params;
    const user = await User.findById(req.user._id);
    const exists = user.savedCards.some((id) => id.toString() === cardId);
    user.savedCards = exists ? user.savedCards.filter((id) => id.toString() !== cardId) : [...user.savedCards, cardId];
    await user.save();
    const populated = await User.findById(req.user._id).populate('savedCards');
    res.json({ success: true, action: exists ? 'removed' : 'saved', savedCards: populated.savedCards });
  } catch (error) { next(error); }
};

exports.updateCompareCards = async (req, res, next) => {
  try {
    const { cardIds } = req.body;
    const cleanIds = Array.isArray(cardIds) ? cardIds.slice(0, 4) : [];
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { compareCards: cleanIds },
      { new: true }
    ).populate('compareCards');
    res.json({ success: true, compareCards: user.compareCards || [] });
  } catch (error) { next(error); }
};
