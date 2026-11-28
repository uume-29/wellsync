const express = require('express');
const router = express.Router();
const { getWeeklyInsights } = require('../controllers/insightsController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/weekly', getWeeklyInsights);

module.exports = router;
