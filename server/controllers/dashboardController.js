const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');

// @desc    Get summary totals
// @route   GET /api/dashboard/summary
const getSummary = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const now = new Date();
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const endOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));

    // All-time totals
    const allTimeTotals = await Transaction.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
        },
      },
    ]);

    let totalIncome = 0;
    let totalExpenses = 0;
    allTimeTotals.forEach((t) => {
      if (t._id === 'income') totalIncome = t.total;
      if (t._id === 'expense') totalExpenses = t.total;
    });

    // Current month totals
    const monthTotals = await Transaction.aggregate([
      { $match: { userId, date: { $gte: startOfMonth, $lte: endOfMonth } } },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
        },
      },
    ]);

    let currentMonthIncome = 0;
    let currentMonthExpenses = 0;
    monthTotals.forEach((t) => {
      if (t._id === 'income') currentMonthIncome = t.total;
      if (t._id === 'expense') currentMonthExpenses = t.total;
    });

    res.json({
      success: true,
      summary: {
        totalIncome,
        totalExpenses,
        totalBalance: totalIncome - totalExpenses,
        currentMonthIncome,
        currentMonthExpenses,
        currentMonthSavings: currentMonthIncome - currentMonthExpenses,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get analytics data
// @route   GET /api/dashboard/analytics
const getAnalytics = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const now = new Date();

    // Last 6 months monthly income vs expenses
    const sixMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));

    const monthlyRaw = await Transaction.aggregate([
      { $match: { userId, date: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Build monthly data map
    const monthlyMap = {};
    monthlyRaw.forEach(({ _id, total }) => {
      const key = `${_id.year}-${_id.month}`;
      if (!monthlyMap[key]) monthlyMap[key] = { year: _id.year, month: _id.month, income: 0, expenses: 0 };
      if (_id.type === 'income') monthlyMap[key].income = total;
      if (_id.type === 'expense') monthlyMap[key].expenses = total;
    });
    const monthlyData = [];
    for (let i = 5; i >= 0; i -= 1) {
      const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const year = cursor.getFullYear();
      const month = cursor.getMonth() + 1;
      const key = `${year}-${month}`;
      monthlyData.push(monthlyMap[key] || { year, month, income: 0, expenses: 0 });
    }

    // Category expenses for current month
    const startOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const endOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));

    const categoryExpenses = await Transaction.aggregate([
      { $match: { userId, type: 'expense', date: { $gte: startOfMonth, $lte: endOfMonth } } },
      {
        $group: {
          _id: '$category',
          amount: { $sum: '$amount' },
        },
      },
      { $project: { _id: 0, category: '$_id', amount: 1 } },
      { $sort: { amount: -1 } },
    ]);

    // Last 30 days daily spending trend
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setUTCDate(thirtyDaysAgo.getUTCDate() - 29);
    thirtyDaysAgo.setUTCHours(0, 0, 0, 0);

    const spendingRaw = await Transaction.aggregate([
      { $match: { userId, type: 'expense', date: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            day: { $dayOfMonth: '$date' },
          },
          amount: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } },
    ]);

    const spendingMap = {};
    spendingRaw.forEach(({ _id, amount }) => {
      const key = `${_id.year}-${String(_id.month).padStart(2, '0')}-${String(_id.day).padStart(2, '0')}`;
      spendingMap[key] = amount;
    });
    const spendingTrend = Array.from({ length: 30 }, (_, index) => {
      const cursor = new Date(now);
      cursor.setUTCDate(now.getUTCDate() - (29 - index));
      const key = `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, '0')}-${String(cursor.getUTCDate()).padStart(2, '0')}`;
      return { date: key, amount: spendingMap[key] || 0 };
    });

    res.json({
      success: true,
      analytics: { monthlyData, categoryExpenses, spendingTrend },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get recent transactions (last 5)
// @route   GET /api/dashboard/recent-transactions
const getRecentTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({ userId: req.user.id })
      .sort({ date: -1, _id: -1 })
      .limit(5);

    res.json({ success: true, transactions });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSummary, getAnalytics, getRecentTransactions };
