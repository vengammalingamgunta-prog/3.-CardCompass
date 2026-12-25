const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { aiLimiter } = require('../middleware/rateLimiter');
const { chatWithAgent, getChatHistory, clearConversation, finderQuery } = require('../controllers/aiController');
const router = express.Router();

router.use(protect);
router.use(aiLimiter);
router.post('/chat', chatWithAgent);
router.post('/finder', finderQuery);
router.get('/history', getChatHistory);
router.delete('/history/:conversationId', clearConversation);
module.exports = router;
