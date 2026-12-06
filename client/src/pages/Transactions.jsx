import { useState, useEffect, useCallback } from 'react';
import useDebounce from '../hooks/useDebounce';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { transactionService } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import {
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  errorMessage,
  formatDate,
} from '../utils/finance';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Badge from '../components/ui/Badge';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import LoadingSkeleton from '../components/ui/LoadingSkeleton';
import EmptyState from '../components/ui/EmptyState';
import TransactionModal from '../components/transactions/TransactionModal';

export default function Transactions({ onlyType = null }) {
  const { formatAmount } = useCurrency();

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  // Search input with debounce
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 500);

  // Filters
  const [typeFilter, setTypeFilter] = useState(onlyType || 'all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState('date_desc');

  // Modal & Dialog state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [deletingTransaction, setDeletingTransaction] = useState(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch]);

  // Dynamic categories based on selected type
  const availableCategories =
    typeFilter === 'income'
      ? INCOME_CATEGORIES
      : typeFilter === 'expense'
      ? EXPENSE_CATEGORIES
      : Array.from(new Set([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES])).sort();

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit,
        sortBy,
      };

      const resolvedType = onlyType || (typeFilter !== 'all' ? typeFilter : undefined);
      if (resolvedType) params.type = resolvedType;
      if (categoryFilter !== 'all') params.category = categoryFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const { data } = await transactionService.getAll(params);
      setTransactions(data.transactions || []);
      setTotalCount(data.total || 0);
      setTotalPages(Math.max(1, data.pages || 1));
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to load transactions'));
    } finally {
      setLoading(false);
    }
  }, [page, limit, sortBy, onlyType, typeFilter, categoryFilter, startDate, endDate, debouncedSearch]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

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
    setDeletingLoading(true);
    try {
      await transactionService.delete(deletingTransaction._id);
      toast.success('Transaction deleted successfully');
      setDeletingTransaction(null);
      fetchTransactions();
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to delete transaction'));
    } finally {
      setDeletingLoading(false);
    }
  };

  const handleResetFilters = () => {
    setSearchInput('');
    if (!onlyType) setTypeFilter('all');
    setCategoryFilter('all');
    setStartDate('');
    setEndDate('');
    setSortBy('date_desc');
    setPage(1);
  };

  const hasActiveFilters =
    debouncedSearch ||
    (!onlyType && typeFilter !== 'all') ||
    categoryFilter !== 'all' ||
    startDate ||
    endDate ||
    sortBy !== 'date_desc';

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {onlyType === 'income' ? 'Income' : onlyType === 'expense' ? 'Expenses' : 'Transactions'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {onlyType === 'income'
              ? 'Track, filter, and manage all your earnings'
              : onlyType === 'expense'
              ? 'Monitor, categorize, and control your daily spending'
              : 'Complete history of all your income and expense records'}
          </p>
        </div>
        <Button onClick={handleOpenAdd} size="md">
          <Plus className="w-4 h-4 mr-1" />
          Add {onlyType ? (onlyType === 'income' ? 'Income' : 'Expense') : 'Transaction'}
        </Button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Debounced Search */}
          <div className="lg:col-span-2">
            <Input
              name="search"
              placeholder="Search descriptions..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              icon={Search}
            />
          </div>

          {/* Type Filter (hidden if onlyType is fixed) */}
          {!onlyType ? (
            <Select
              name="type"
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCategoryFilter('all');
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'All Types' },
                { value: 'income', label: 'Income Only' },
                { value: 'expense', label: 'Expenses Only' },
              ]}
            />
          ) : (
            <div className="hidden lg:block lg:col-span-1" />
          )}

          {/* Category Filter */}
          <Select
            name="category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: 'All Categories' },
              ...availableCategories.map((c) => ({ value: c, label: c })),
            ]}
          />

          {/* Sort By */}
          <Select
            name="sortBy"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            options={[
              { value: 'date_desc', label: 'Newest First' },
              { value: 'date_asc', label: 'Oldest First' },
            ]}
          />
        </div>

        {/* Date Range & Clear Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Date Range:</span>
            <input
              type="date"
              aria-label="Start date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs focus:ring-1 focus:ring-primary-500"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              aria-label="End date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs focus:ring-1 focus:ring-primary-500"
            />
          </div>

          {hasActiveFilters && (
            <button
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-500 dark:text-slate-400 dark:hover:text-red-400 transition-colors"
            >
              <X className="w-3.5 h-3.5" /> Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Transactions Table / List */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 sm:px-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            {onlyType === 'income' ? 'Income Records' : onlyType === 'expense' ? 'Expense Records' : 'All Transactions'}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {totalCount} {totalCount === 1 ? 'transaction' : 'transactions'} found
          </span>
        </div>

        {loading ? (
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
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
                    <th className="px-6 py-3.5 font-medium">Type</th>
                    <th className="px-6 py-3.5 font-medium">Payment Method</th>
                    <th className="px-6 py-3.5 text-right font-medium">Amount</th>
                    <th className="px-6 py-3.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {transactions.map((tx) => {
                    const isIncome = tx.type === 'income';
                    return (
                      <tr
                        key={tx._id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        {/* Date */}
                        <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                          {formatDate(tx.date)}
                        </td>

                        {/* Description & Notes */}
                        <td className="px-6 py-4 min-w-50">
                          <p className="font-medium text-slate-900 dark:text-white">
                            {tx.description}
                          </p>
                          {tx.notes && (
                            <p className="text-xs text-slate-400 dark:text-slate-500 truncate max-w-xs mt-0.5">
                              {tx.notes}
                            </p>
                          )}
                        </td>

                        {/* Category */}
                        <td className="px-6 py-4 whitespace-nowrap text-slate-600 dark:text-slate-300">
                          {tx.category}
                        </td>

                        {/* Type Badge */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge variant={isIncome ? 'success' : 'danger'} size="sm">
                            <span className="flex items-center gap-1">
                              {isIncome ? (
                                <ArrowDownLeft className="w-3 h-3" />
                              ) : (
                                <ArrowUpRight className="w-3 h-3" />
                              )}
                              {isIncome ? 'Income' : 'Expense'}
                            </span>
                          </Badge>
                        </td>

                        {/* Payment Method */}
                        <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                          {tx.paymentMethod && tx.paymentMethod !== 'N/A'
                            ? tx.paymentMethod
                            : '—'}
                        </td>

                        {/* Amount */}
                        <td className="px-6 py-4 whitespace-nowrap text-right font-semibold">
                          <span
                            className={
                              isIncome
                                ? 'text-green-600 dark:text-green-400'
                                : 'text-red-600 dark:text-red-400'
                            }
                          >
                            {isIncome ? '+' : '-'}{formatAmount(tx.amount)}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEdit(tx)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-primary-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-primary-400 dark:hover:bg-slate-800 transition-colors"
                              title="Edit transaction"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeletingTransaction(tx)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-950/30 transition-colors"
                              title="Delete transaction"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="p-4 sm:px-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Showing Page {page} of {totalPages}
              </span>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                >
                  Previous
                </Button>

                {/* Numbered buttons */}
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                  .map((p, idx, arr) => (
                    <span key={p} className="flex items-center">
                      {idx > 0 && p !== arr[idx - 1] + 1 && (
                        <span className="px-1 text-slate-400 text-xs">...</span>
                      )}
                      <button
                        onClick={() => setPage(p)}
                        className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
                          p === page
                            ? 'bg-primary-600 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {p}
                      </button>
                    </span>
                  ))}

                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="py-16 px-4">
            <EmptyState
              title="No transactions found"
              description={
                hasActiveFilters
                  ? 'No records match your selected search or filter criteria. Try clearing them.'
                  : 'You have not added any transactions yet. Get started by clicking the button below.'
              }
              actionLabel={hasActiveFilters ? 'Clear Filters' : 'Add First Transaction'}
              onAction={hasActiveFilters ? handleResetFilters : handleOpenAdd}
            />
          </div>
        )}
      </div>

      {/* Edit/Add Modal */}
      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={fetchTransactions}
        transaction={editingTransaction}
        defaultType={onlyType || 'expense'}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingTransaction)}
        onClose={() => setDeletingTransaction(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deletingTransaction?.description}"? This action cannot be undone.`}
        confirmLabel={deletingLoading ? 'Deleting...' : 'Delete'}
        confirmVariant="danger"
      />
    </div>
  );
}
