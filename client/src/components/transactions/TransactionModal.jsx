import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import { transactionService } from '../../services/api';
import {
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  localDate,
  errorMessage,
} from '../../utils/finance';

export default function TransactionModal({
  isOpen,
  onClose,
  onSuccess,
  transaction = null,
  defaultType = 'expense',
}) {
  const isEdit = Boolean(transaction?._id);

  const [type, setType] = useState(defaultType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [date, setDate] = useState(localDate());
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (transaction) {
      setType(transaction.type || defaultType);
      setAmount(transaction.amount ? String(transaction.amount) : '');
      setCategory(transaction.category || '');
      setDescription(transaction.description || '');
      setPaymentMethod(transaction.paymentMethod || 'Cash');
      setDate(transaction.date ? localDate(new Date(transaction.date)) : localDate());
      setNotes(transaction.notes || '');
    } else {
      setType(defaultType);
      setAmount('');
      setCategory(defaultType === 'income' ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
      setDescription('');
      setPaymentMethod('Cash');
      setDate(localDate());
      setNotes('');
    }
    setErrors({});
  }, [transaction, defaultType, isOpen]);

  const currentCategories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  // When type changes, reset category if not in list
  const handleTypeChange = (newType) => {
    setType(newType);
    const catList = newType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    setCategory(catList[0]);
  };

  const validate = () => {
    const errs = {};
    if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
      errs.amount = 'Please enter a valid amount greater than 0';
    }
    if (!description.trim()) {
      errs.description = 'Description is required';
    }
    if (!category) {
      errs.category = 'Category is required';
    }
    if (!date) {
      errs.date = 'Date is required';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    const payload = {
      type,
      amount: Number(amount),
      category,
      description: description.trim(),
      paymentMethod: type === 'income' ? 'N/A' : paymentMethod,
      date,
      notes: notes.trim(),
    };

    try {
      if (isEdit) {
        await transactionService.update(transaction._id, payload);
        toast.success('Transaction updated successfully');
      } else {
        await transactionService.create(payload);
        toast.success(`${type === 'income' ? 'Income' : 'Expense'} added successfully`);
      }
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      toast.error(errorMessage(err, `Failed to ${isEdit ? 'update' : 'create'} transaction`));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? 'Edit Transaction' : `Add ${type === 'income' ? 'Income' : 'Expense'}`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Type Toggle */}
        <div>
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300 block mb-1.5">
            Transaction Type
          </label>
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-700 rounded-lg">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`py-2 text-sm font-medium rounded-md transition-colors ${
                type === 'expense'
                  ? 'bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`py-2 text-sm font-medium rounded-md transition-colors ${
                type === 'income'
                  ? 'bg-white dark:bg-slate-800 text-green-600 dark:text-green-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Income
            </button>
          </div>
        </div>

        {/* Amount & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label="Amount"
            name="amount"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            error={errors.amount}
            required
          />
          <Input
            label="Date"
            name="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            error={errors.date}
            required
          />
        </div>

        {/* Category & Payment Method */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label="Category"
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={currentCategories.map((c) => ({ value: c, label: c }))}
            error={errors.category}
            required
          />
          {type === 'expense' ? (
            <Select
              label="Payment Method"
              name="paymentMethod"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              options={PAYMENT_METHODS.map((pm) => ({ value: pm, label: pm }))}
            />
          ) : (
            <div className="flex flex-col gap-1 opacity-50 pointer-events-none">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Payment Method
              </label>
              <div className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/50 text-slate-500">
                N/A (Income)
              </div>
            </div>
          )}
        </div>

        {/* Description */}
        <Input
          label="Description"
          name="description"
          placeholder="e.g. Grocery shopping, Client payment"
          maxLength={160}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          error={errors.description}
          required
        />

        {/* Notes */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="notes"
            className="text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Notes (Optional)
          </label>
          <textarea
            id="notes"
            name="notes"
            rows="2"
            maxLength="1000"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Additional context or remarks..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors duration-150 resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-3 border-t border-slate-200 dark:border-slate-700">
          <Button variant="outline" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading} variant={type === 'income' ? 'primary' : 'danger'}>
            {isEdit ? 'Save Changes' : `Add ${type === 'income' ? 'Income' : 'Expense'}`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
