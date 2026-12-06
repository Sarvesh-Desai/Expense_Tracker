const express = require('express');
const router = express.Router();
const {
  getMonthlyReport,
  getYearlyReport,
  getCategoryReport,
  getDailyReport,
  getWeeklyReport,
} = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/daily', getDailyReport);
router.get('/weekly', getWeeklyReport);
router.get('/monthly', getMonthlyReport);
router.get('/yearly', getYearlyReport);
router.get('/category', getCategoryReport);

module.exports = router;
