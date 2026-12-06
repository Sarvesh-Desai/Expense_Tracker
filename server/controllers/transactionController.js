const { validationResult } = require('express-validator');
const Transaction = require('../models/Transaction');
const { getDateRange } = require('../utils/dateRange');

const INCOME_CATEGORIES = ['Salary', 'Freelancing', 'Business', 'Investments', 'Other'];
const EXPENSE_CATEGORIES = [
  'Food', 'Shopping', 'Transportation', 'Education', 'Healthcare',
  'Entertainment', 'Bills & Utilities', 'Rent', 'Travel', 'Groceries', 'Other',
];
const PAYMENT_METHODS = ['Cash', 'UPI', 'Credit Card', 'Debit Card', 'Net Banking'];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Get all transactions for user (with filtering, pagination, search)
// @route   GET /api/transactions
const getTransactions = async (req, res, next) => {
  try {
    const {
      type,
      category,
      paymentMethod,
      startDate,
      endDate,
      sortBy = 'date_desc',
      page = 1,
      limit = 10,
      search,
    } = req.query;

    const filter = { userId: req.user.id };

    if (type && !['income', 'expense'].includes(type)) {
      return res.status(400).json({ success: false, message: 'Type must be income or expense' });
    }
    if (type) filter.type = type;
    if (category !== undefined) {
      if (typeof category !== 'string' || ![...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES].includes(category)) {
        return res.status(400).json({ success: false, message: 'Invalid category' });
      }
      filter.category = category;
    }
    if (paymentMethod !== undefined) {
      if (typeof paymentMethod !== 'string' || ![...PAYMENT_METHODS, 'N/A'].includes(paymentMethod)) {
        return res.status(400).json({ success: false, message: 'Invalid payment method' });
      }
      filter.paymentMethod = paymentMethod;
    }
    if (startDate || endDate) {
      const range = getDateRange(startDate, endDate);
      filter.date = {};
      if (range.start) filter.date.$gte = range.start;
      if (range.end) filter.date.$lte = range.end;
    }
    if (search !== undefined && typeof search !== 'string') {
      return res.status(400).json({ success: false, message: 'Search must be a text value' });
    }
    if (search) {
      filter.description = { $regex: escapeRegex(search.slice(0, 100)), $options: 'i' };
    }

    if (!/^\d+$/.test(String(page)) || !/^\d+$/.test(String(limit))) {
      return res.status(400).json({ success: false, message: 'Page and limit must be positive integers' });
    }
    const pageNum = parseInt(page, 10);
    const limitNum = Math.min(parseInt(limit, 10), 100);
    if (!Number.isInteger(pageNum) || pageNum < 1 || !Number.isInteger(limitNum) || limitNum < 1) {
      return res.status(400).json({ success: false, message: 'Page and limit must be positive integers' });
    }
    if (!['date_asc', 'date_desc'].includes(sortBy)) {
      return res.status(400).json({ success: false, message: 'Invalid sort order' });
    }
    const sortOptions = { date: sortBy === 'date_asc' ? 1 : -1, _id: sortBy === 'date_asc' ? 1 : -1 };
    const skip = (pageNum - 1) * limitNum;

    const [transactions, total] = await Promise.all([
      Transaction.find(filter).sort(sortOptions).skip(skip).limit(limitNum),
      Transaction.countDocuments(filter),
    ]);

    res.json({
      success: true,
      transactions,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create transaction
// @route   POST /api/transactions
const createTransaction = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, message: errors.array().map((e) => e.msg).join(', ') });
    }

    const { type, amount, category, description, paymentMethod, date, notes } = req.body;
    const validCategories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!validCategories.includes(category)) {
      return res.status(422).json({ success: false, message: 'Category is not valid for this transaction type' });
    }
    if (type === 'expense' && !['Cash', 'UPI', 'Credit Card', 'Debit Card', 'Net Banking'].includes(paymentMethod)) {
      return res.status(422).json({ success: false, message: 'A valid payment method is required for expenses' });
    }
    if (type === 'income' && paymentMethod && paymentMethod !== 'N/A') {
      return res.status(422).json({ success: false, message: 'Income transactions do not use an expense payment method' });
    }

    const transaction = await Transaction.create({
      userId: req.user.id,
      type,
      amount,
      category,
      description,
      paymentMethod,
      date,
      notes,
    });

    res.status(201).json({ success: true, transaction });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single transaction
// @route   GET /api/transactions/:id
const getTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOne({ _id: req.params.id, userId: req.user.id });
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }
    res.json({ success: true, transaction });
  } catch (error) {
    next(error);
  }
};

// @desc    Update transaction
// @route   PUT /api/transactions/:id
const updateTransaction = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ success: false, message: errors.array().map((e) => e.msg).join(', ') });
    }

    const allowedFields = ['type', 'amount', 'category', 'description', 'paymentMethod', 'date', 'notes'];
    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
    );
    if (Object.keys(updates).length === 0) {
      return res.status(422).json({ success: false, message: 'At least one transaction field is required' });
    }
    const existing = await Transaction.findOne({ _id: req.params.id, userId: req.user.id });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }
    const finalType = updates.type || existing.type;
    const finalCategory = updates.category || existing.category;
    let finalPaymentMethod = updates.paymentMethod || existing.paymentMethod;
    if (finalType === 'income') {
      updates.paymentMethod = 'N/A';
      finalPaymentMethod = 'N/A';
    }
    const validCategories = finalType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!validCategories.includes(finalCategory)) {
      return res.status(422).json({ success: false, message: 'Category is not valid for this transaction type' });
    }
    if (finalType === 'expense' && !['Cash', 'UPI', 'Credit Card', 'Debit Card', 'Net Banking'].includes(finalPaymentMethod)) {
      return res.status(422).json({ success: false, message: 'A valid payment method is required for expenses' });
    }
    if (finalType === 'income' && finalPaymentMethod && finalPaymentMethod !== 'N/A') {
      return res.status(422).json({ success: false, message: 'Income transactions do not use an expense payment method' });
    }
    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      updates,
      { new: true, runValidators: true }
    );

    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    res.json({ success: true, transaction });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete transaction
// @route   DELETE /api/transactions/:id
const deleteTransaction = async (req, res, next) => {
  try {
    const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }
    res.json({ success: true, message: 'Transaction deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getTransactions, createTransaction, getTransaction, updateTransaction, deleteTransaction };
