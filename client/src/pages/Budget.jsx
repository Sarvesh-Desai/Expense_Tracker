import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Trash2,
  AlertTriangle,
  Target,
  ShoppingBag,
  Car,
  GraduationCap,
  HeartPulse,
  Film,
  Zap,
  Home,
  Plane,
  ShoppingCart,
  Utensils,
  FolderMinus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { budgetService } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { EXPENSE_CATEGORIES, errorMessage } from '../utils/finance';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Modal from '../components/ui/Modal';
import Badge from '../components/ui/Badge';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import LoadingSkeleton from '../components/ui/LoadingSkeleton';
import EmptyState from '../components/ui/EmptyState';

// Map icons to categories
const CATEGORY_ICONS = {
  Food: Utensils,
  Shopping: ShoppingBag,
  Transportation: Car,
  Education: GraduationCap,
  Healthcare: HeartPulse,
  Entertainment: Film,
  'Bills & Utilities': Zap,
  Rent: Home,
  Travel: Plane,
  Groceries: ShoppingCart,
  Other: FolderMinus,
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const INITIAL_DATE = new Date();

export default function Budget() {
  const { formatAmount } = useCurrency();

  const now = INITIAL_DATE;
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);
  const [budgetCategory, setBudgetCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [budgetAmount, setBudgetAmount] = useState('');
  const [savingLoading, setSavingLoading] = useState(false);

  // Delete state
  const [deletingBudget, setDeletingBudget] = useState(null);

  const fetchBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await budgetService.getAll();
      setBudgets(data.budgets || []);
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to load budgets'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  // Filter budgets matching the selected month and year
  const currentBudgets = useMemo(() => {
    return budgets.filter(
      (b) => b.month === selectedMonth && b.year === selectedYear
    );
  }, [budgets, selectedMonth, selectedYear]);

  // Overall totals for selected month
  const totalBudgeted = useMemo(() => {
    return currentBudgets.reduce((acc, b) => acc + (b.amount || 0), 0);
  }, [currentBudgets]);

  const totalSpent = useMemo(() => {
    return currentBudgets.reduce((acc, b) => acc + (b.spent || 0), 0);
  }, [currentBudgets]);

  // Month navigation
  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const handleOpenAdd = () => {
    setEditingBudget(null);
    setBudgetCategory(EXPENSE_CATEGORIES[0]);
    setBudgetAmount('');
    setModalOpen(true);
  };

  const handleOpenEdit = (b) => {
    setEditingBudget(b);
    setBudgetCategory(b.category);
    setBudgetAmount(String(b.amount));
    setModalOpen(true);
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    if (!budgetAmount || isNaN(Number(budgetAmount)) || Number(budgetAmount) <= 0) {
      toast.error('Please enter a valid budget amount');
      return;
    }

    setSavingLoading(true);
    try {
      if (editingBudget) {
        await budgetService.update(editingBudget._id, {
          amount: Number(budgetAmount),
        });
        toast.success('Budget limit updated');
      } else {
        await budgetService.create({
          category: budgetCategory,
          amount: Number(budgetAmount),
          month: selectedMonth,
          year: selectedYear,
        });
        toast.success('Budget created successfully');
      }
      setModalOpen(false);
      fetchBudgets();
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to save budget'));
    } finally {
      setSavingLoading(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingBudget) return;
    try {
      await budgetService.delete(deletingBudget._id);
      toast.success('Budget deleted successfully');
      setDeletingBudget(null);
      fetchBudgets();
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to delete budget'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Navigation and Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Budget Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Set category limits to keep your monthly expenses in check.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Month / Year Navigator */}
          <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-2 py-1 shadow-sm">
            <button
              onClick={handlePrevMonth}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Previous Month"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200 px-3 min-w-[130px] text-center select-none">
              {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Next Month"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <Button onClick={handleOpenAdd} size="md">
            <Plus className="w-4 h-4 mr-1" />
            Create Budget
          </Button>
        </div>
      </div>

      {/* Monthly Overview Stat Banners */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Budgeted ({MONTH_NAMES[selectedMonth - 1]})
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {formatAmount(totalBudgeted)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Spent
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {formatAmount(totalSpent)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Remaining Budget
          </p>
          <p
            className={`text-2xl font-bold mt-1 ${
              totalBudgeted - totalSpent >= 0
                ? 'text-green-600 dark:text-green-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatAmount(totalBudgeted - totalSpent)}
          </p>
        </div>
      </div>

      {/* Budget Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <LoadingSkeleton key={i} className="h-56 w-full rounded-2xl" />
          ))}
        </div>
      ) : currentBudgets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {currentBudgets.map((b) => {
            const Icon = CATEGORY_ICONS[b.category] || Target;
            const spent = b.spent || 0;
            const amount = b.amount || 0;
            const percent = amount > 0 ? Math.round((spent / amount) * 100) : 0;
            const remaining = amount - spent;
            const isOver = spent > amount;

            // Progress bar color based on percentage:
            // green < 75%, yellow 75-90%, red > 90%
            let progressColor = 'bg-green-500';
            if (percent > 90) {
              progressColor = 'bg-red-500';
            } else if (percent >= 75) {
              progressColor = 'bg-amber-500';
            }

            return (
              <div
                key={b._id}
                className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between transition-all hover:shadow-md"
              >
                <div>
                  {/* Top: Category Name + Icon & Edit/Delete actions */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-slate-900 dark:text-white text-base">
                          {b.category}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {MONTH_NAMES[b.month - 1]} {b.year}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEdit(b)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-primary-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="Edit Budget"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeletingBudget(b)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        title="Delete Budget"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Warning Badge if Over Budget */}
                  {isOver && (
                    <div className="mt-3">
                      <Badge variant="danger" size="sm">
                        <span className="flex items-center gap-1 font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" /> Over Budget
                        </span>
                      </Badge>
                    </div>
                  )}

                  {/* Spent vs Budget amount */}
                  <div className="mt-4 flex items-baseline justify-between text-sm">
                    <span className="text-slate-500 dark:text-slate-400">Spent:</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatAmount(spent)}{' '}
                      <span className="text-xs font-normal text-slate-400">
                        / {formatAmount(amount)}
                      </span>
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-2 w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
                      style={{ width: `${Math.min(percent, 100)}%` }}
                    />
                  </div>

                  {/* Percentage label & Remaining amount */}
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {percent}% Used
                    </span>
                    <span
                      className={`font-medium ${
                        isOver
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {isOver
                        ? `${formatAmount(Math.abs(remaining))} over limit`
                        : `${formatAmount(remaining)} remaining`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center">
          <EmptyState
            title={`No budgets set for ${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`}
            description="Create monthly category budgets to keep an eye on your spending limits."
            actionLabel="Create Budget"
            onAction={handleOpenAdd}
          />
        </div>
      )}

      {/* Create / Edit Budget Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBudget ? `Edit ${editingBudget.category} Budget` : 'Create Monthly Budget'}
        size="md"
      >
        <form onSubmit={handleSaveBudget} className="space-y-4">
          {!editingBudget && (
            <Select
              label="Expense Category"
              name="category"
              value={budgetCategory}
              onChange={(e) => setBudgetCategory(e.target.value)}
              options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c }))}
              required
            />
          )}

          <Input
            label="Monthly Budget Amount"
            name="amount"
            type="number"
            step="0.01"
            min="0"
            placeholder="e.g. 5000"
            value={budgetAmount}
            onChange={(e) => setBudgetAmount(e.target.value)}
            required
          />

          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-xs text-slate-500 dark:text-slate-400">
            Target month:{' '}
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <Button variant="outline" type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={savingLoading}>
              {editingBudget ? 'Update Budget' : 'Set Budget'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingBudget)}
        onClose={() => setDeletingBudget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Budget"
        message={`Are you sure you want to delete the budget for "${deletingBudget?.category}"?`}
        confirmLabel="Delete"
        confirmVariant="danger"
      />
    </div>
  );
}
