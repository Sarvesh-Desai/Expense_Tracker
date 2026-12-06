const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');
const {
  getDateRange,
  getDayRange,
  getWeekRange,
  getMonthRange,
  getYearRange,
} = require('../utils/dateRange');

const summarizeTransactions = (transactions) => {
  let income = 0;
  let expenses = 0;
  const categoryMap = {};

  transactions.forEach((t) => {
    if (t.type === 'income') income += t.amount;
    else {
      expenses += t.amount;
      if (!categoryMap[t.category]) categoryMap[t.category] = 0;
      categoryMap[t.category] += t.amount;
    }
  });

  const categoryBreakdown = Object.entries(categoryMap)
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: expenses > 0 ? Math.round((amount / expenses) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    income,
    expenses,
    netSavings: income - expenses,
    savingsRate: income > 0 ? Math.round(((income - expenses) / income) * 100) : 0,
    transactionCount: transactions.length,
    transactions,
    categoryBreakdown,
  };
};

const getPeriodReport = async (userId, startDate, endDate) => {
  const transactions = await Transaction.find({
    userId,
    date: { $gte: startDate, $lte: endDate },
  }).sort({ date: -1, createdAt: -1 });

  return summarizeTransactions(transactions);
};

// @desc    Get monthly report
// @route   GET /api/reports/monthly?month=&year=
const getMonthlyReport = async (req, res, next) => {
  try {
    const month = req.query.month === undefined ? new Date().getMonth() + 1 : Number(req.query.month);
    const year = req.query.year === undefined ? new Date().getFullYear() : Number(req.query.year);
    if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(year) || year < 2000 || year > 2100) {
      return res.status(400).json({ success: false, message: 'A valid month and year are required' });
    }

    const { start: startDate, end: endDate } = getMonthRange(month, year);

    const period = await getPeriodReport(req.user.id, startDate, endDate);

    res.json({
      success: true,
      report: {
        month,
        year,
        ...period,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get yearly report
// @route   GET /api/reports/yearly?year=
const getYearlyReport = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const year = req.query.year === undefined ? new Date().getFullYear() : Number(req.query.year);
    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
      return res.status(400).json({ success: false, message: 'A valid year is required' });
    }

    const { start: startDate, end: endDate } = getYearRange(year);

    const monthlyData = await Transaction.aggregate([
      { $match: { userId, date: { $gte: startDate, $lte: endDate } } },
      {
        $group: {
          _id: { month: { $month: '$date' }, type: '$type' },
          total: { $sum: '$amount' },
        },
      },
      { $sort: { '_id.month': 1 } },
    ]);

    // Build 12-month structure
    const months = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      income: 0,
      expenses: 0,
    }));

    monthlyData.forEach(({ _id, total }) => {
      const idx = _id.month - 1;
      if (_id.type === 'income') months[idx].income = total;
      if (_id.type === 'expense') months[idx].expenses = total;
    });

    const totalIncome = months.reduce((s, m) => s + m.income, 0);
    const totalExpenses = months.reduce((s, m) => s + m.expenses, 0);

    res.json({
      success: true,
      report: {
        year,
        totalIncome,
        totalExpenses,
        netSavings: totalIncome - totalExpenses,
        savingsRate: totalIncome > 0 ? Math.round(((totalIncome - totalExpenses) / totalIncome) * 100) : 0,
        monthlyData: months.map((m) => ({ ...m, netSavings: m.income - m.expenses })),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get category report
// @route   GET /api/reports/category?startDate=&endDate=
const getCategoryReport = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const { startDate, endDate } = req.query;

    const matchFilter = { userId, type: 'expense' };
    if (startDate || endDate) {
      const range = getDateRange(startDate, endDate);
      matchFilter.date = {};
      if (range.start) matchFilter.date.$gte = range.start;
      if (range.end) matchFilter.date.$lte = range.end;
    }

    const categoryData = await Transaction.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: '$category',
          amount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $project: { _id: 0, category: '$_id', amount: 1, count: 1 } },
      { $sort: { amount: -1 } },
    ]);

    const totalExpenses = categoryData.reduce((s, c) => s + c.amount, 0);

    const categoryBreakdown = categoryData.map((c) => ({
      ...c,
      percentage: totalExpenses > 0 ? Math.round((c.amount / totalExpenses) * 100) : 0,
    }));

    res.json({
      success: true,
      report: {
        startDate: startDate || null,
        endDate: endDate || null,
        totalExpenses,
        categoryBreakdown,
      },
    });
  } catch (error) {
    next(error);
  }
};

const todayUtc = () => new Date().toISOString().slice(0, 10);

const getDailyReport = async (req, res, next) => {
  try {
    const date = req.query.date || todayUtc();
    const { start, end } = getDayRange(date);
    const period = await getPeriodReport(req.user.id, start, end);
    res.json({
      success: true,
      report: {
        date,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        ...period,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getWeeklyReport = async (req, res, next) => {
  try {
    const date = req.query.date || todayUtc();
    const { start, end } = getWeekRange(date);
    const period = await getPeriodReport(req.user.id, start, end);
    res.json({
      success: true,
      report: {
        date,
        startDate: start.toISOString().slice(0, 10),
        endDate: end.toISOString().slice(0, 10),
        ...period,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMonthlyReport,
  getYearlyReport,
  getCategoryReport,
  getDailyReport,
  getWeeklyReport,
};
