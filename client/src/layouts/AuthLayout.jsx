import { Outlet } from 'react-router-dom';
import { Wallet, ShieldCheck, PieChart, TrendingUp, Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const CURRENT_YEAR = new Date().getFullYear();

export default function AuthLayout() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 transition-colors">
      {/* Left side: Branding & Hero (Desktop) */}
      <div className="relative hidden lg:flex flex-col justify-between w-1/2 p-12 bg-gradient-to-br from-primary-600 via-indigo-600 to-primary-900 text-white overflow-hidden">
        {/* Background Decorative Circles */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 rounded-full bg-white/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />

        {/* Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex items-center justify-center w-11 h-11 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 shadow-inner">
            <Wallet className="w-6 h-6 text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight">ExpenseFlow</span>
        </div>

        {/* Content Showcase */}
        <div className="relative z-10 my-auto max-w-lg space-y-8 py-12">
          <div>
            <h2 className="text-4xl font-extrabold tracking-tight leading-tight mb-4">
              Take complete control of your finances.
            </h2>
            <p className="text-primary-100 text-lg leading-relaxed">
              Track expenses, set realistic monthly budgets, view deep visual analytics, and achieve your financial goals effortlessly.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3.5 bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/10">
              <div className="p-2 rounded-lg bg-white/10 text-emerald-300">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-sm">Real-time Financial Analytics</h4>
                <p className="text-xs text-primary-200">Interactive charts comparing income vs expenses</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/10">
              <div className="p-2 rounded-lg bg-white/10 text-amber-300">
                <PieChart className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-sm">Smart Category Budgets</h4>
                <p className="text-xs text-primary-200">Get alerts before exceeding monthly spending limits</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/10">
              <div className="p-2 rounded-lg bg-white/10 text-cyan-300">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-sm">Bank-grade Security</h4>
                <p className="text-xs text-primary-200">Secure JWT authentication with encrypted data</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-primary-200/80">
          <span>&copy; {CURRENT_YEAR} ExpenseFlow Inc. All rights reserved.</span>
          <span className="flex items-center gap-2">Built for high performance</span>
        </div>
      </div>

      {/* Right side: Form container */}
      <div className="relative flex flex-col flex-1 min-h-screen">
        {/* Top bar with Theme toggle */}
        <div className="flex items-center justify-between p-6 lg:justify-end">
          {/* Mobile Logo */}
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-primary-600 text-white">
              <Wallet className="w-4 h-4" />
            </div>
            <span className="font-bold text-lg text-slate-900 dark:text-white">ExpenseFlow</span>
          </div>

          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5 text-amber-400" />
            ) : (
              <Moon className="w-5 h-5 text-slate-600" />
            )}
          </button>
        </div>

        {/* Auth form outlet */}
        <div className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 lg:px-12">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}
