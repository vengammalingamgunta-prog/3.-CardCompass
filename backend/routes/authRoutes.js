const express = require('express');
const { autoSession } = require('../controllers/authController');
const router = express.Router();

router.post('/auto-session', autoSession);

module.exports = router;
