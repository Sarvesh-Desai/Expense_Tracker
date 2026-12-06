const { validationResult } = require('express-validator');
const Budget = require('../models/Budget');
const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');

// @desc    Get all budgets with spent amounts
// @route   GET /api/budgets
const getBudgets = async (req, res, next) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    const budgets = await Budget.find({ userId: req.user.id });

    // For each budget compute spent amount
    const budgetsWithSpent = await Promise.all(
      budgets.map(async (budget) => {
        const startOfMonth = new Date(Date.UTC(budget.year, budget.month - 1, 1));
        const endOfMonth = new Date(Date.UTC(budget.year, budget.month, 0, 23, 59, 59, 999));

        const result = await Transaction.aggregate([
          {
            $match: {
              userId,
              type: 'expense',
              category: budget.category,
              date: { $gte: startOfMonth, $lte: endOfMonth },
            },
          },
          { $group: { _id: null, spent: { $sum: '$amount' } } },
        ]);

        const spent = result.length > 0 ? result[0].spent : 0;

        return {
          ...budget.toObject(),
          spent,
          remaining: budget.amount - spent,
          percentUsed: budget.amount > 0 ? Math.round((spent / budget.amount) * 100) : 0,
        };
      })
    );

    res.json({ success: true, budgets: budgetsWithSpent });
  } catch (error) {
    next(error);
  }
};

// @desc    Create budget
// @route   POST /api/budgets
const createBudget = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, message: errors.array().map((e) => e.msg).join(', ') });
    }

    const { category, amount, month, year } = req.body;

    // Check for duplicate
    const existing = await Budget.findOne({ userId: req.user.id, category, month, year });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Budget for ${category} in ${month}/${year} already exists`,
      });
    }

    const budget = await Budget.create({ userId: req.user.id, category, amount, month, year });
    res.status(201).json({ success: true, budget });
  } catch (error) {
    next(error);
  }
};

// @desc    Update budget
// @route   PUT /api/budgets/:id
const updateBudget = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, message: errors.array().map((e) => e.msg).join(', ') });
    }

    const updates = {};
    for (const field of ['category', 'amount', 'month', 'year']) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    if (Object.keys(updates).length === 0) {
      return res.status(422).json({ success: false, message: 'At least one budget field is required' });
    }
    const existingBudget = await Budget.findOne({ _id: req.params.id, userId: req.user.id });
    if (!existingBudget) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }

    const finalCategory = updates.category ?? existingBudget.category;
    const finalMonth = updates.month ?? existingBudget.month;
    const finalYear = updates.year ?? existingBudget.year;
    const duplicate = await Budget.findOne({
      _id: { $ne: existingBudget._id },
      userId: req.user.id,
      category: finalCategory,
      month: finalMonth,
      year: finalYear,
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `Budget for ${finalCategory} in ${finalMonth}/${finalYear} already exists`,
      });
    }

    const budget = await Budget.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      updates,
      { new: true, runValidators: true }
    );

    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }

    res.json({ success: true, budget });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete budget
// @route   DELETE /api/budgets/:id
const deleteBudget = async (req, res, next) => {
  try {
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!budget) {
      return res.status(404).json({ success: false, message: 'Budget not found' });
    }
    res.json({ success: true, message: 'Budget deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getBudgets, createBudget, updateBudget, deleteBudget };
