const mongoose = require('mongoose');

const INCOME_CATEGORIES = ['Salary', 'Freelancing', 'Business', 'Investments', 'Other'];
const EXPENSE_CATEGORIES = [
  'Food', 'Shopping', 'Transportation', 'Education', 'Healthcare',
  'Entertainment', 'Bills & Utilities', 'Rent', 'Travel', 'Groceries', 'Other',
];

const transactionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ['income', 'expense'],
    required: [true, 'Transaction type is required'],
  },
  amount: {
    type: Number,
    required: [true, 'Amount is required'],
    min: [0.01, 'Amount must be greater than zero'],
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES],
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: 160,
  },
  paymentMethod: {
    type: String,
    enum: ['Cash', 'UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'N/A'],
    default: 'N/A',
  },
  date: {
    type: Date,
    required: [true, 'Date is required'],
  },
  notes: {
    type: String,
    trim: true,
    maxlength: 1000,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Compound index on userId and date
transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, type: 1, date: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
