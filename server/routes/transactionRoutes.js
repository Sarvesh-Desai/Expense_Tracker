const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getTransactions,
  createTransaction,
  getTransaction,
  updateTransaction,
  deleteTransaction,
} = require('../controllers/transactionController');
const { protect } = require('../middleware/auth');

const INCOME_CATEGORIES = ['Salary', 'Freelancing', 'Business', 'Investments', 'Other'];
const EXPENSE_CATEGORIES = [
  'Food', 'Shopping', 'Transportation', 'Education', 'Healthcare',
  'Entertainment', 'Bills & Utilities', 'Rent', 'Travel', 'Groceries', 'Other',
];

const transactionValidation = [
  body('type').isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('amount').isNumeric().isFloat({ min: 0.01 }).withMessage('Amount must be greater than zero'),
  body('category').isString().trim().isIn([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]).withMessage('Invalid transaction category'),
  body('description').isString().trim().notEmpty().isLength({ max: 160 }).withMessage('Description is required and must be 160 characters or fewer'),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('paymentMethod')
    .optional()
    .isIn(['Cash', 'UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'N/A'])
    .withMessage('Invalid payment method'),
  body('notes').optional().isString().isLength({ max: 1000 }).withMessage('Notes must be 1000 characters or fewer'),
];

const updateValidation = [
  body('type').optional().isIn(['income', 'expense']).withMessage('Type must be income or expense'),
  body('amount').optional().isNumeric().isFloat({ min: 0.01 }).withMessage('Amount must be greater than zero'),
  body('category').optional().isString().trim().isIn([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]).withMessage('Invalid transaction category'),
  body('description').optional().isString().trim().notEmpty().isLength({ max: 160 }).withMessage('Description is required and must be 160 characters or fewer'),
  body('date').optional().isISO8601().withMessage('Valid date is required'),
  body('paymentMethod')
    .optional()
    .isIn(['Cash', 'UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'N/A'])
    .withMessage('Invalid payment method'),
  body('notes').optional().isString().isLength({ max: 1000 }).withMessage('Notes must be 1000 characters or fewer'),
];

router.use(protect);

router.get('/', getTransactions);
router.post('/', transactionValidation, createTransaction);
router.get('/:id', getTransaction);
router.put('/:id', updateValidation, updateTransaction);
router.delete('/:id', deleteTransaction);

module.exports = router;
