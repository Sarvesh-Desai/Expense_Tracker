import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Plus,
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import toast from 'react-hot-toast';
import { dashboardService } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { errorMessage, formatDate } from '../utils/finance';
import StatCard from '../components/ui/StatCard';
import LoadingSkeleton from '../components/ui/LoadingSkeleton';
import EmptyState from '../components/ui/EmptyState';
import Button from '../components/ui/Button';
import TransactionModal from '../components/transactions/TransactionModal';

const PALETTE = [
  '#6366f1',
  '#22c55e',
  '#ef4444',
  '#f59e0b',
  '#06b6d4',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
];

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export default function Dashboard() {
  const { formatAmount } = useCurrency();

  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Quick transaction modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('expense');

  const fetchData = async () => {
    try {
      const [summaryRes, analyticsRes, recentRes] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getAnalytics(),
        dashboardService.getRecentTransactions(),
      ]);

      setSummary(summaryRes.data.summary);
      setAnalytics(analyticsRes.data.analytics);
      setRecentTransactions(recentRes.data.transactions || []);
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to load dashboard data'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Format monthly data for 6-month bar chart
  const formattedMonthlyData = useMemo(() => {
    if (!analytics?.monthlyData) return [];
    return analytics.monthlyData.map((item) => ({
      ...item,
      name: `${MONTH_NAMES[item.month - 1]} '${String(item.year).slice(-2)}`,
    }));
  }, [analytics]);

  const categoryExpenses = analytics?.categoryExpenses || [];
  const spendingTrend = analytics?.spendingTrend || [];

  const handleOpenAddModal = (type) => {
    setModalType(type);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Financial Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Overview of your cash flow, budget limits, and spending trends.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleOpenAddModal('income')}
            className="text-green-600 dark:text-green-400 border-green-200 dark:border-green-800 hover:bg-green-50 dark:hover:bg-green-950/30"
          >
            <Plus className="w-4 h-4" /> Add Income
          </Button>
          <Button
            size="sm"
            onClick={() => handleOpenAddModal('expense')}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            <Plus className="w-4 h-4" /> Add Expense
          </Button>
        </div>
      </div>

      {/* Row 1: 4 StatCards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Balance"
          value={formatAmount(summary?.totalBalance || 0)}
          icon={Wallet}
          color="indigo"
          loading={loading}
        />
        <StatCard
          title="Total Income"
          value={formatAmount(summary?.totalIncome || 0)}
          icon={TrendingUp}
          color="green"
          loading={loading}
        />
        <StatCard
          title="Total Expenses"
          value={formatAmount(summary?.totalExpenses || 0)}
          icon={TrendingDown}
          color="red"
          loading={loading}
        />
        <StatCard
          title="Monthly Savings"
          value={formatAmount(summary?.currentMonthSavings || 0)}
          icon={PiggyBank}
          color="purple"
          loading={loading}
        />
      </div>

      {!loading && summary && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">Savings Overview</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Current month income versus expenses
              </p>
            </div>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Savings rate:{' '}
              <span className="text-primary-600 dark:text-primary-400">
                {summary.currentMonthIncome > 0
                  ? Math.round((summary.currentMonthSavings / summary.currentMonthIncome) * 100)
                  : 0}
                %
              </span>
            </p>
          </div>
          {(() => {
            const income = summary.currentMonthIncome || 0;
            const expenses = summary.currentMonthExpenses || 0;
            const total = Math.max(income, expenses, 1);
            return (
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-green-600 dark:text-green-400">Income</span>
                    <span>{formatAmount(income)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-green-500 rounded-full" style={{ width: `${Math.min((income / total) * 100, 100)}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-red-600 dark:text-red-400">Expenses</span>
                    <span>{formatAmount(expenses)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-red-500 rounded-full" style={{ width: `${Math.min((expenses / total) * 100, 100)}%` }} />
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Row 2: Middle Row - Bar Chart & Pie Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Bar Chart (Monthly Income vs Expenses last 6 months) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Income vs Expenses
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Monthly cash flow comparison for the last 6 months
                </p>
              </div>
            </div>

            {loading ? (
              <LoadingSkeleton className="h-72 w-full" />
            ) : formattedMonthlyData.some((item) => item.income || item.expenses) ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={formattedMonthlyData}
                    margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      fontSize={12}
                      tick={{ fill: '#64748b' }}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      fontSize={12}
                      tick={{ fill: '#64748b' }}
                      tickFormatter={(val) => `${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                    />
                    <Tooltip
                      formatter={(value) => [formatAmount(value)]}
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        color: '#f8fafc',
                      }}
                    />
                    <Legend />
                    <Bar
                      dataKey="income"
                      name="Income"
                      fill="#22c55e"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="expenses"
                      name="Expenses"
                      fill="#ef4444"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                title="No monthly data yet"
                description="Add income or expense transactions to view your monthly trends."
              />
            )}
          </div>
        </div>

        {/* Right: Pie Chart (Expense Categories this month) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Monthly Expenses by Category
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Where your money went this month
                </p>
              </div>
            </div>

            {loading ? (
              <LoadingSkeleton className="h-72 w-full" />
            ) : categoryExpenses.length > 0 ? (
              <div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryExpenses}
                        dataKey="amount"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {categoryExpenses.map((entry, index) => (
                          <Cell
                            key={`cell-${entry.category}`}
                            fill={PALETTE[index % PALETTE.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => [formatAmount(value)]}
                        contentStyle={{
                          backgroundColor: '#1e293b',
                          borderColor: '#334155',
                          borderRadius: '0.5rem',
                          color: '#f8fafc',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 max-h-24 overflow-y-auto pr-1">
                  {categoryExpenses.map((entry, index) => (
                    <div
                      key={entry.category}
                      className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300"
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: PALETTE[index % PALETTE.length] }}
                        />
                        <span className="truncate">{entry.category}</span>
                      </div>
                      <span className="font-medium text-slate-900 dark:text-white shrink-0 ml-1">
                        {formatAmount(entry.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState
                title="No expenses this month"
                description="Once you record an expense for this month, category distributions will appear here."
              />
            )}
          </div>
        </div>
      </div>

      {/* Row 3: Bottom Row - Line Chart (Spending Trend) & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Line Chart (Spending Trend last 30 days) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Spending Trend (Last 30 Days)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Daily expense fluctuations
                </p>
              </div>
            </div>

            {loading ? (
              <LoadingSkeleton className="h-64 w-full" />
            ) : spendingTrend.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={spendingTrend}
                    margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="date"
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      tick={{ fill: '#64748b' }}
                      tickFormatter={(d) => {
                        const parts = d.split('-');
                        return `${parts[2]}/${parts[1]}`;
                      }}
                      minTickGap={20}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      tick={{ fill: '#64748b' }}
                      tickFormatter={(val) => `${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                    />
                    <Tooltip
                      labelFormatter={(d) => formatDate(d)}
                      formatter={(val) => [formatAmount(val), 'Spending']}
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        color: '#f8fafc',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="amount"
                      stroke="#6366f1"
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                title="No recent daily spending"
                description="Daily expense records for the last 30 days will show up here."
              />
            )}
          </div>
        </div>

        {/* Right: Recent Transactions List (Last 5) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  Recent Transactions
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Latest 5 entries across all accounts
                </p>
              </div>
              <Link
                to="/transactions"
                className="text-xs font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400 flex items-center gap-1 transition-colors"
              >
                View all <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {loading ? (
              <div className="p-5 space-y-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <LoadingSkeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : recentTransactions.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentTransactions.map((tx) => {
                  const isIncome = tx.type === 'income';
                  return (
                    <div
                      key={tx._id}
                      className="p-4 flex items-center justify-between hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isIncome
                              ? 'bg-green-100 text-green-600 dark:bg-green-950/50 dark:text-green-400'
                              : 'bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-400'
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {tx.description}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {tx.category} • {formatDate(tx.date)}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0 ml-3">
                        <span
                          className={`text-sm font-semibold ${
                            isIncome
                              ? 'text-green-600 dark:text-green-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {isIncome ? '+' : '-'}{formatAmount(tx.amount)}
                        </span>
                        <div className="text-[10px] text-slate-400">
                          {tx.paymentMethod && tx.paymentMethod !== 'N/A' ? tx.paymentMethod : ''}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8">
                <EmptyState
                  title="No transactions yet"
                  description="Start by adding your first income or expense."
                  actionLabel="Add Transaction"
                  onAction={() => handleOpenAddModal('expense')}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Transaction Modal */}
      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={fetchData}
        defaultType={modalType}
      />
    </div>
  );
}
