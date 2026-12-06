const express = require('express');
const router = express.Router();
const { getSummary, getAnalytics, getRecentTransactions } = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/summary', getSummary);
router.get('/analytics', getAnalytics);
router.get('/recent-transactions', getRecentTransactions);

module.exports = router;
