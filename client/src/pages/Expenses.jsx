import { useState, useEffect, useCallback, useMemo } from 'react';
import useDebounce from '../hooks/useDebounce';
import {
  TrendingDown,
  Plus,
  Edit2,
  Trash2,
  Calendar,
  PieChart,
  X,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { transactionService, dashboardService } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  errorMessage,
  formatDate,
} from '../utils/finance';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import StatCard from '../components/ui/StatCard';
import Badge from '../components/ui/Badge';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import LoadingSkeleton from '../components/ui/LoadingSkeleton';
import EmptyState from '../components/ui/EmptyState';
import TransactionModal from '../components/transactions/TransactionModal';

export default function Expenses() {
  const { formatAmount } = useCurrency();

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryData, setSummaryData] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const limit = 10;

  // Modal / Confirm state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [deletingTransaction, setDeletingTransaction] = useState(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  // Fetch summary & analytics
  const fetchSummaries = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const [sumRes, anaRes] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getAnalytics(),
      ]);
      setSummaryData(sumRes.data.summary);
      setAnalyticsData(anaRes.data.analytics);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not load expense summary'));
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  // Fetch expense transactions
  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        type: 'expense',
        page,
        limit,
        sortBy: 'date_desc',
      };
      if (paymentMethodFilter !== 'all') params.paymentMethod = paymentMethodFilter;
      if (categoryFilter !== 'all') params.category = categoryFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const { data } = await transactionService.getAll(params);
      setTransactions(data.transactions || []);
      setTotalCount(data.total || 0);
      setTotalPages(Math.max(1, data.pages || 1));
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to load expense transactions'));
    } finally {
      setLoading(false);
    }
  }, [page, categoryFilter, paymentMethodFilter, startDate, endDate, debouncedSearch]);

  useEffect(() => {
    fetchSummaries();
  }, [fetchSummaries]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Summary card metrics
  const totalExpenses = summaryData?.totalExpenses || 0;
  const currentMonthExpenses = summaryData?.currentMonthExpenses || 0;

  // Largest expense category
  const largestCategory = useMemo(() => {
    const categories = analyticsData?.categoryExpenses || [];
    if (categories.length === 0) return { name: 'None', amount: 0 };
    return {
      name: categories[0].category,
      amount: categories[0].amount,
    };
  }, [analyticsData]);

  const handleOpenAdd = () => {
    setEditingTransaction(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (tx) => {
    setEditingTransaction(tx);
    setModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingTransaction) return;
    try {
      await transactionService.delete(deletingTransaction._id);
      toast.success('Expense transaction deleted');
      setDeletingTransaction(null);
      fetchTransactions();
      fetchSummaries();
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to delete transaction'));
    }
  };

  const handleResetFilters = () => {
    setCategoryFilter('all');
    setPaymentMethodFilter('all');
    setStartDate('');
    setEndDate('');
    setSearch('');
    setPage(1);
  };

  const hasActiveFilters =
    categoryFilter !== 'all' ||
    paymentMethodFilter !== 'all' ||
    startDate ||
    endDate ||
    debouncedSearch;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Expenses Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Monitor, categorize, and control your daily purchases and bills.
          </p>
        </div>
        <Button onClick={handleOpenAdd} size="md" className="bg-red-600 hover:bg-red-700 text-white">
          <Plus className="w-4 h-4 mr-1" />
          Add Expense
        </Button>
      </div>

      {/* 3 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Expenses"
          value={formatAmount(totalExpenses)}
          icon={TrendingDown}
          color="red"
          loading={summaryLoading}
        />
        <StatCard
          title="This Month's Expenses"
          value={formatAmount(currentMonthExpenses)}
          icon={Calendar}
          color="indigo"
          loading={summaryLoading}
        />
        <StatCard
          title="Top Expense Category"
          value={largestCategory.name}
          icon={PieChart}
          color="blue"
          loading={summaryLoading}
        />
      </div>

      {/* Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Search */}
          <div className="lg:col-span-2">
            <Input
              placeholder="Search expenses..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={Search}
            />
          </div>

          {/* Category Dropdown */}
          <Select
            name="category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Categories' },
              ...EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c })),
            ]}
          />

          {/* Payment Method */}
          <Select
            name="paymentMethod"
            value={paymentMethodFilter}
            onChange={(e) => {
              setPaymentMethodFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Payment Methods' },
              ...PAYMENT_METHODS.map((pm) => ({ value: pm, label: pm })),
            ]}
          />

          {/* Date Range quick toggle / container */}
          <div className="flex items-center gap-1.5 text-xs">
            <input
              type="date"
              aria-label="Start date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="w-1/2 px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:ring-1 focus:ring-primary-500"
            />
            <span className="text-slate-400">-</span>
            <input
              type="date"
              aria-label="End date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="w-1/2 px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:ring-1 focus:ring-primary-500"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-500 dark:text-slate-400 dark:hover:text-red-400 transition-colors"
            >
              <X className="w-3.5 h-3.5" /> Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* Expenses Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            Expense Records ({totalCount})
          </h2>
        </div>

        {loading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <LoadingSkeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : transactions.length > 0 ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 dark:bg-slate-800/50 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-6 py-3.5 font-medium">Date</th>
                    <th className="px-6 py-3.5 font-medium">Description</th>
                    <th className="px-6 py-3.5 font-medium">Category</th>
                    <th className="px-6 py-3.5 font-medium">Payment Method</th>
                    <th className="px-6 py-3.5 font-medium">Notes</th>
                    <th className="px-6 py-3.5 text-right font-medium">Amount</th>
                    <th className="px-6 py-3.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {transactions.map((tx) => (
                    <tr
                      key={tx._id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(tx.date)}
                      </td>
                      <td className="px-6 py-4 min-w-[180px]">
                        <p className="font-medium text-slate-900 dark:text-white">
                          {tx.description}
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant="danger" size="sm">
                          {tx.category}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
                        {tx.paymentMethod && tx.paymentMethod !== 'N/A'
                          ? tx.paymentMethod
                          : '—'}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-400 dark:text-slate-500 max-w-xs truncate">
                        {tx.notes || '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right font-semibold text-red-600 dark:text-red-400">
                        -{formatAmount(tx.amount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(tx)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-primary-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-primary-400 dark:hover:bg-slate-800 transition-colors"
                            title="Edit expense"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeletingTransaction(tx)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-950/30 transition-colors"
                            title="Delete expense"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="p-4 sm:px-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Page {page} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="py-16 px-4">
            <EmptyState
              title="No expenses found"
              description="Keep track of your expenditures by recording your expenses."
              actionLabel="Add Expense"
              onAction={handleOpenAdd}
            />
          </div>
        )}
      </div>

      {/* Modal */}
      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => {
          fetchTransactions();
          fetchSummaries();
        }}
        transaction={editingTransaction}
        defaultType="expense"
      />

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deletingTransaction)}
        onClose={() => setDeletingTransaction(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Expense"
        message={`Are you sure you want to delete "${deletingTransaction?.description}"?`}
        confirmLabel="Delete"
        confirmVariant="danger"
      />
    </div>
  );
}
