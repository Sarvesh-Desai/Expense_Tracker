const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { getBudgets, createBudget, updateBudget, deleteBudget } = require('../controllers/budgetController');
const { protect } = require('../middleware/auth');

const budgetValidation = [
  body('category').isString().trim().isIn(['Food', 'Shopping', 'Transportation', 'Education', 'Healthcare', 'Entertainment', 'Bills & Utilities', 'Rent', 'Travel', 'Groceries', 'Other']).withMessage('Invalid budget category'),
  body('amount').isNumeric().isFloat({ min: 0.01 }).withMessage('Amount must be greater than zero'),
  body('month').isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12'),
  body('year').isInt({ min: 2000, max: 2100 }).withMessage('Valid year is required'),
];

const updateBudgetValidation = [
  body('category').optional().isString().trim().isIn(['Food', 'Shopping', 'Transportation', 'Education', 'Healthcare', 'Entertainment', 'Bills & Utilities', 'Rent', 'Travel', 'Groceries', 'Other']).withMessage('Invalid budget category'),
  body('amount').optional().isNumeric().isFloat({ min: 0.01 }).withMessage('Amount must be greater than zero'),
  body('month').optional().isInt({ min: 1, max: 12 }).withMessage('Month must be between 1 and 12'),
  body('year').optional().isInt({ min: 2000, max: 2100 }).withMessage('Valid year is required'),
];

router.use(protect);

router.get('/', getBudgets);
router.post('/', budgetValidation, createBudget);
router.put('/:id', updateBudgetValidation, updateBudget);
router.delete('/:id', deleteBudget);

module.exports = router;
