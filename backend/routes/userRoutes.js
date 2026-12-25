const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { getProfile, updateProfile, getSavedCards, toggleSavedCard, updateCompareCards } = require('../controllers/userController');
const router = express.Router();

router.use(protect);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/saved-cards', getSavedCards);
router.post('/saved-cards/:cardId', toggleSavedCard);
router.put('/compare-cards', updateCompareCards);
module.exports = router;
