import { useState, useEffect, useCallback, useMemo } from 'react';
import { Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import toast from 'react-hot-toast';
import { reportService, transactionService } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { errorMessage, formatDate, localDate } from '../utils/finance';
import { exportTransactionsCsv } from '../utils/csv';
import Button from '../components/ui/Button';
import Select from '../components/ui/Select';
import Badge from '../components/ui/Badge';
import LoadingSkeleton from '../components/ui/LoadingSkeleton';
import EmptyState from '../components/ui/EmptyState';
import PeriodReport from '../components/reports/PeriodReport';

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
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const INITIAL_DATE = new Date();

export default function Reports() {
  const { formatAmount } = useCurrency();

  const now = INITIAL_DATE;
  const [activeTab, setActiveTab] = useState('daily');

  const [dailyDate, setDailyDate] = useState(localDate(now));
  const [dailyReport, setDailyReport] = useState(null);
  const [dailyLoading, setDailyLoading] = useState(false);

  const [weeklyDate, setWeeklyDate] = useState(localDate(now));
  const [weeklyReport, setWeeklyReport] = useState(null);
  const [weeklyLoading, setWeeklyLoading] = useState(false);

  // --- Monthly Tab State ---
  const [monthlyMonth, setMonthlyMonth] = useState(now.getMonth() + 1);
  const [monthlyYear, setMonthlyYear] = useState(now.getFullYear());
  const [monthlyReport, setMonthlyReport] = useState(null);
  const [monthlyLoading, setMonthlyLoading] = useState(false);

  // --- Yearly Tab State ---
  const [yearlyYear, setYearlyYear] = useState(now.getFullYear());
  const [yearlyReport, setYearlyReport] = useState(null);
  const [yearlyLoading, setYearlyLoading] = useState(false);

  // --- Category Tab State ---
  const [categoryStart, setCategoryStart] = useState(
    localDate(new Date(now.getFullYear(), now.getMonth(), 1))
  );
  const [categoryEnd, setCategoryEnd] = useState(localDate(now));
  const [categoryReport, setCategoryReport] = useState(null);
  const [categoryLoading, setCategoryLoading] = useState(false);

  // --- Date Range Tab State ---
  const [rangeStart, setRangeStart] = useState(
    localDate(new Date(now.getFullYear(), now.getMonth() - 1, 1))
  );
  const [rangeEnd, setRangeEnd] = useState(localDate(now));
  const [rangeReport, setRangeReport] = useState(null);
  const [rangeTransactions, setRangeTransactions] = useState([]);
  const [rangeLoading, setRangeLoading] = useState(false);

  const fetchDaily = useCallback(async () => {
    setDailyLoading(true);
    try {
      const { data } = await reportService.getDaily({ date: dailyDate });
      setDailyReport(data.report);
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to load daily report'));
    } finally {
      setDailyLoading(false);
    }
  }, [dailyDate]);

  const fetchWeekly = useCallback(async () => {
    setWeeklyLoading(true);
    try {
      const { data } = await reportService.getWeekly({ date: weeklyDate });
      setWeeklyReport(data.report);
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to load weekly report'));
    } finally {
      setWeeklyLoading(false);
    }
  }, [weeklyDate]);

  // Fetch Monthly Report
  const fetchMonthly = useCallback(async () => {
    setMonthlyLoading(true);
    try {
      const { data } = await reportService.getMonthly({
        month: monthlyMonth,
        year: monthlyYear,
      });
      setMonthlyReport(data.report);
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to load monthly report'));
    } finally {
      setMonthlyLoading(false);
    }
  }, [monthlyMonth, monthlyYear]);

  // Fetch Yearly Report
  const fetchYearly = useCallback(async () => {
    setYearlyLoading(true);
    try {
      const { data } = await reportService.getYearly({
        year: yearlyYear,
      });
      setYearlyReport(data.report);
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to load yearly report'));
    } finally {
      setYearlyLoading(false);
    }
  }, [yearlyYear]);

  // Fetch Category Report
  const fetchCategory = useCallback(async () => {
    setCategoryLoading(true);
    try {
      const { data } = await reportService.getCategory({
        startDate: categoryStart,
        endDate: categoryEnd,
      });
      setCategoryReport(data.report);
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to load category report'));
    } finally {
      setCategoryLoading(false);
    }
  }, [categoryStart, categoryEnd]);

  // Fetch Date Range Report
  const fetchDateRange = useCallback(async () => {
    setRangeLoading(true);
    try {
      const [catRes, firstTransactions] = await Promise.all([
        reportService.getCategory({ startDate: rangeStart, endDate: rangeEnd }),
        transactionService.getAll({
          startDate: rangeStart,
          endDate: rangeEnd,
          page: 1,
          limit: 100,
          sortBy: 'date_desc',
        }),
      ]);
      const allTransactions = firstTransactions.data.transactions || [];
      const pages = firstTransactions.data.pages || 1;
      for (let page = 2; page <= pages; page += 1) {
        const { data } = await transactionService.getAll({
          startDate: rangeStart,
          endDate: rangeEnd,
          page,
          limit: 100,
          sortBy: 'date_desc',
        });
        allTransactions.push(...(data.transactions || []));
      }
      setRangeReport(catRes.data.report);
      setRangeTransactions(allTransactions);
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to load date range report'));
    } finally {
      setRangeLoading(false);
    }
  }, [rangeStart, rangeEnd]);

  // Trigger data fetching based on active tab
  useEffect(() => {
    if (activeTab === 'daily') fetchDaily();
    else if (activeTab === 'weekly') fetchWeekly();
    else if (activeTab === 'monthly') fetchMonthly();
    else if (activeTab === 'yearly') fetchYearly();
    else if (activeTab === 'category') fetchCategory();
    else if (activeTab === 'dateRange') fetchDateRange();
  }, [activeTab, fetchDaily, fetchWeekly, fetchMonthly, fetchYearly, fetchCategory, fetchDateRange]);

  // Summary for Date Range tab
  const rangeSummary = useMemo(() => {
    let income = 0;
    let expenses = 0;
    rangeTransactions.forEach((t) => {
      if (t.type === 'income') income += t.amount;
      else expenses += t.amount;
    });
    return {
      income,
      expenses,
      net: income - expenses,
    };
  }, [rangeTransactions]);

  const setRangePreset = (days) => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(end.getDate() - days + 1);
    setRangeStart(localDate(start));
    setRangeEnd(localDate(end));
  };

  // Yearly monthly chart data formatted
  const yearlyChartData = useMemo(() => {
    if (!yearlyReport?.monthlyData) return [];
    return yearlyReport.monthlyData.map((m) => ({
      ...m,
      name: MONTH_NAMES[m.month - 1].slice(0, 3),
    }));
  }, [yearlyReport]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Reports & Analytics
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Deep visual breakdowns, category comparisons, and financial statements.
        </p>
      </div>

      {/* Tabs navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 space-x-2 sm:space-x-8 overflow-x-auto pb-px">
        {[
          { id: 'daily', label: 'Daily' },
          { id: 'weekly', label: 'Weekly' },
          { id: 'monthly', label: 'Monthly' },
          { id: 'yearly', label: 'Yearly' },
          { id: 'category', label: 'Category' },
          { id: 'dateRange', label: 'Date Range' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`py-3 px-1 text-sm font-semibold border-b-2 whitespace-nowrap transition-colors ${
              activeTab === tab.id
                ? 'border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-400'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'daily' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <input
              type="date"
              value={dailyDate}
              onChange={(e) => setDailyDate(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportTransactionsCsv(dailyReport?.transactions || [], `daily-report-${dailyDate}.csv`)}
              disabled={!dailyReport?.transactions?.length}
            >
              <Download className="w-4 h-4 mr-1.5" />
              Export CSV
            </Button>
          </div>
          <PeriodReport
            loading={dailyLoading}
            report={dailyReport}
            formatAmount={formatAmount}
            emptyTitle="No expenses for this day"
            emptyDescription="Record a transaction on this date to see the daily breakdown."
          />
        </div>
      )}

      {activeTab === 'weekly' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <input
                type="date"
                value={weeklyDate}
                onChange={(e) => setWeeklyDate(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
              />
              {weeklyReport?.startDate && weeklyReport?.endDate && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  Week of {weeklyReport.startDate} to {weeklyReport.endDate}
                </p>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportTransactionsCsv(weeklyReport?.transactions || [], `weekly-report-${weeklyDate}.csv`)}
              disabled={!weeklyReport?.transactions?.length}
            >
              <Download className="w-4 h-4 mr-1.5" />
              Export CSV
            </Button>
          </div>
          <PeriodReport
            loading={weeklyLoading}
            report={weeklyReport}
            formatAmount={formatAmount}
            emptyTitle="No expenses this week"
            emptyDescription="Pick a date in the week you want to analyse."
          />
        </div>
      )}

      {/* ==================== TAB 1: MONTHLY ==================== */}
      {activeTab === 'monthly' && (
        <div className="space-y-6">
          {/* Controls: Month/Year selector & Export CSV */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-40">
                <Select
                  name="month"
                  value={monthlyMonth}
                  onChange={(e) => setMonthlyMonth(Number(e.target.value))}
                  options={MONTH_NAMES.map((m, idx) => ({
                    value: idx + 1,
                    label: m,
                  }))}
                />
              </div>
              <div className="w-32">
                <Select
                  name="year"
                  value={monthlyYear}
                  onChange={(e) => setMonthlyYear(Number(e.target.value))}
                  options={[2023, 2024, 2025, 2026, 2027].map((y) => ({
                    value: y,
                    label: String(y),
                  }))}
                />
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportTransactionsCsv(
                  monthlyReport?.transactions || [],
                  `report-${MONTH_NAMES[monthlyMonth - 1]}-${monthlyYear}.csv`
                )
              }
              disabled={!monthlyReport?.transactions?.length}
            >
              <Download className="w-4 h-4 mr-1.5" />
              Export CSV
            </Button>
          </div>

          {/* Summary Cards: Income, Expenses, Net Savings */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Income</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
                {formatAmount(monthlyReport?.income || 0)}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Expenses</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
                {formatAmount(monthlyReport?.expenses || 0)}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Net Savings</p>
              <p
                className={`text-2xl font-bold mt-1 ${
                  (monthlyReport?.netSavings || 0) >= 0
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {formatAmount(monthlyReport?.netSavings || 0)}
              </p>
            </div>
          </div>

          {/* Bar Chart: Category breakdown */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
              Category Breakdown ({MONTH_NAMES[monthlyMonth - 1]} {monthlyYear})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Expenses distributed across categories
            </p>

            {monthlyLoading ? (
              <LoadingSkeleton className="h-64 w-full" />
            ) : monthlyReport?.categoryBreakdown?.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyReport.categoryBreakdown}
                    margin={{ top: 10, right: 10, left: -10, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="category"
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      tick={{ fill: '#64748b' }}
                      angle={-25}
                      textAnchor="end"
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      tick={{ fill: '#64748b' }}
                      tickFormatter={(val) => `${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                    />
                    <Tooltip
                      formatter={(val) => [formatAmount(val), 'Spent']}
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        color: '#f8fafc',
                      }}
                    />
                    <Bar dataKey="amount" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState
                title="No expenses for this month"
                description="Once transactions are recorded, category distributions will appear here."
              />
            )}
          </div>

          {/* Transactions list for that month */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="p-4 sm:px-6 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Monthly Activity ({monthlyReport?.transactions?.length || 0} Records)
              </h3>
            </div>
            {monthlyReport?.transactions?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 dark:bg-slate-800/50 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-6 py-3 font-medium">Date</th>
                      <th className="px-6 py-3 font-medium">Description</th>
                      <th className="px-6 py-3 font-medium">Category</th>
                      <th className="px-6 py-3 font-medium">Type</th>
                      <th className="px-6 py-3 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {monthlyReport.transactions.map((tx) => {
                      const isIncome = tx.type === 'income';
                      return (
                        <tr key={tx._id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                          <td className="px-6 py-3 whitespace-nowrap text-xs text-slate-500">
                            {formatDate(tx.date)}
                          </td>
                          <td className="px-6 py-3 font-medium text-slate-900 dark:text-white">
                            {tx.description}
                          </td>
                          <td className="px-6 py-3 text-slate-600 dark:text-slate-300">
                            {tx.category}
                          </td>
                          <td className="px-6 py-3">
                            <Badge variant={isIncome ? 'success' : 'danger'} size="sm">
                              {isIncome ? 'Income' : 'Expense'}
                            </Badge>
                          </td>
                          <td
                            className={`px-6 py-3 text-right font-semibold whitespace-nowrap ${
                              isIncome
                                ? 'text-green-600 dark:text-green-400'
                                : 'text-red-600 dark:text-red-400'
                            }`}
                          >
                            {isIncome ? '+' : '-'}{formatAmount(tx.amount)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-8 text-center text-sm text-slate-500">
                No transactions recorded for this month.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: YEARLY ==================== */}
      {activeTab === 'yearly' && (
        <div className="space-y-6">
          {/* Controls: Year selector */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Select Year
            </span>
            <div className="w-36">
              <Select
                name="year"
                value={yearlyYear}
                onChange={(e) => setYearlyYear(Number(e.target.value))}
                options={[2023, 2024, 2025, 2026, 2027].map((y) => ({
                  value: y,
                  label: String(y),
                }))}
              />
            </div>
          </div>

          {/* Yearly Totals */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Income ({yearlyYear})</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
                {formatAmount(yearlyReport?.totalIncome || 0)}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Expenses ({yearlyYear})</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
                {formatAmount(yearlyReport?.totalExpenses || 0)}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Net Yearly Savings</p>
              <p
                className={`text-2xl font-bold mt-1 ${
                  (yearlyReport?.netSavings || 0) >= 0
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {formatAmount(yearlyReport?.netSavings || 0)}
              </p>
            </div>
          </div>

          {/* 12-Month Bar Chart */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
              12-Month Cash Flow Overview ({yearlyYear})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Monthly income vs expenses breakdown
            </p>

            {yearlyLoading ? (
              <LoadingSkeleton className="h-80 w-full" />
            ) : yearlyChartData.length > 0 ? (
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={yearlyChartData}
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
                      formatter={(val) => [formatAmount(val)]}
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        color: '#f8fafc',
                      }}
                    />
                    <Legend />
                    <Bar dataKey="income" name="Income" fill="#22c55e" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No yearly activity" description="No transactions found for this year." />
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: CATEGORY ==================== */}
      {activeTab === 'category' && (
        <div className="space-y-6">
          {/* Date range filter */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Filter Range:
            </span>
            <input
              type="date"
              aria-label="Start date"
              value={categoryStart}
              onChange={(e) => setCategoryStart(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              aria-label="End date"
              value={categoryEnd}
              onChange={(e) => setCategoryEnd(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Pie Chart */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                  Category Distribution
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Total Expenses: {formatAmount(categoryReport?.totalExpenses || 0)}
                </p>

                {categoryLoading ? (
                  <LoadingSkeleton className="h-64 w-full" />
                ) : categoryReport?.categoryBreakdown?.length > 0 ? (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryReport.categoryBreakdown}
                          dataKey="amount"
                          nameKey="category"
                          cx="50%"
                          cy="50%"
                          innerRadius={50}
                          outerRadius={85}
                          paddingAngle={3}
                        >
                          {categoryReport.categoryBreakdown.map((entry, index) => (
                            <Cell
                              key={`cell-${entry.category}`}
                              fill={PALETTE[index % PALETTE.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val) => [formatAmount(val), 'Amount']}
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
                ) : (
                  <EmptyState title="No expenses found" description="No expense transactions in this range." />
                )}
              </div>
            </div>

            {/* Table with category, total spent, % of total */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col justify-between">
              <div>
                <div className="p-4 sm:px-6 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="font-semibold text-slate-900 dark:text-white">
                    Category Breakdown Details
                  </h3>
                </div>
                {categoryReport?.categoryBreakdown?.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50/80 dark:bg-slate-800/50 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <tr>
                          <th className="px-6 py-3 font-medium">Category</th>
                          <th className="px-6 py-3 font-medium">Count</th>
                          <th className="px-6 py-3 text-right font-medium">Total Spent</th>
                          <th className="px-6 py-3 text-right font-medium">% of Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {categoryReport.categoryBreakdown.map((c, i) => (
                          <tr key={c.category} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                            <td className="px-6 py-3.5 font-medium text-slate-900 dark:text-white flex items-center gap-2">
                              <span
                                className="w-3 h-3 rounded-full shrink-0"
                                style={{ backgroundColor: PALETTE[i % PALETTE.length] }}
                              />
                              {c.category}
                            </td>
                            <td className="px-6 py-3.5 text-slate-500 text-xs">
                              {c.count} transactions
                            </td>
                            <td className="px-6 py-3.5 text-right font-semibold text-slate-900 dark:text-white">
                              {formatAmount(c.amount)}
                            </td>
                            <td className="px-6 py-3.5 text-right font-medium text-slate-600 dark:text-slate-300">
                              {c.percentage}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No category data available for this range.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: DATE RANGE ==================== */}
      {activeTab === 'dateRange' && (
        <div className="space-y-6">
          {/* Start and end date pickers */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Custom Range:
              </span>
              <input
                type="date"
                aria-label="Start date"
                value={rangeStart}
                onChange={(e) => setRangeStart(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                aria-label="End date"
                value={rangeEnd}
                onChange={(e) => setRangeEnd(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-slate-200"
              />
              <Button variant="outline" size="sm" onClick={() => setRangePreset(1)}>Today</Button>
              <Button variant="outline" size="sm" onClick={() => setRangePreset(7)}>Last 7 days</Button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportTransactionsCsv(rangeTransactions, `custom-range-${rangeStart}-to-${rangeEnd}.csv`)
              }
              disabled={!rangeTransactions.length}
            >
              <Download className="w-4 h-4 mr-1.5" /> Export Data
            </Button>
          </div>

          {/* Income vs Expense Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Income</p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400 mt-1">
                {formatAmount(rangeSummary.income)}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Expenses</p>
              <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
                {formatAmount(rangeSummary.expenses)}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Net Balance</p>
              <p
                className={`text-2xl font-bold mt-1 ${
                  rangeSummary.net >= 0
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {formatAmount(rangeSummary.net)}
              </p>
            </div>
          </div>

          {/* Category Breakdown for Custom Date Range */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
              Category Breakdown for Custom Range
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Expenses from {formatDate(rangeStart)} to {formatDate(rangeEnd)}
            </p>

            {rangeLoading ? (
              <LoadingSkeleton className="h-64 w-full" />
            ) : rangeReport?.categoryBreakdown?.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={rangeReport.categoryBreakdown}
                    margin={{ top: 10, right: 10, left: -10, bottom: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="category"
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      tick={{ fill: '#64748b' }}
                      angle={-25}
                      textAnchor="end"
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      fontSize={11}
                      tick={{ fill: '#64748b' }}
                      tickFormatter={(val) => `${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                    />
                    <Tooltip
                      formatter={(val) => [formatAmount(val), 'Spent']}
                      contentStyle={{
                        backgroundColor: '#1e293b',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        color: '#f8fafc',
                      }}
                    />
                    <Bar dataKey="amount" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No expenses in this date range" description="Try selecting a wider date range." />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
