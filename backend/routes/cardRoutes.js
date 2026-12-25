const express = require('express');
const {
  getAllCards,
  getCardBySlug,
  sendApplyOtp,
  verifyApplyOtpAndTrack,
  getRecommendations,
  compareCards,
  trackApplyClick,
  hostVerifyAndList,
  hostUpdateCard,
  hostUpdateApplicationStatus,
  hostAddManualPurchase,
} = require('../controllers/cardController');
const { protect } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/', getAllCards);
router.get('/slug/:slug', getCardBySlug);
router.post('/apply-otp/send', sendApplyOtp);
router.post('/apply-otp/verify', verifyApplyOtpAndTrack);
router.post('/recommendations', protect, getRecommendations);
router.post('/recommendations/public', getRecommendations);
router.post('/compare', compareCards);
router.post('/track-apply/:cardId', trackApplyClick);

// Host ProfitShare Analytics, Purchases & Cashback Management
router.post('/host/verify', hostVerifyAndList);
router.put('/host/:cardId', hostUpdateCard);
router.put('/host/applications/:appId', hostUpdateApplicationStatus);
router.post('/host/applications/manual', hostAddManualPurchase);

module.exports = router;
