import { TrendingUp, TrendingDown } from 'lucide-react';
import LoadingSkeleton from './LoadingSkeleton';

const colorMap = {
  indigo: {
    bg: 'bg-indigo-100 dark:bg-indigo-900/30',
    icon: 'text-indigo-600 dark:text-indigo-400',
  },
  green: {
    bg: 'bg-green-100 dark:bg-green-900/30',
    icon: 'text-green-600 dark:text-green-400',
  },
  red: {
    bg: 'bg-red-100 dark:bg-red-900/30',
    icon: 'text-red-600 dark:text-red-400',
  },
  blue: {
    bg: 'bg-blue-100 dark:bg-blue-900/30',
    icon: 'text-blue-600 dark:text-blue-400',
  },
  purple: {
    bg: 'bg-purple-100 dark:bg-purple-900/30',
    icon: 'text-purple-600 dark:text-purple-400',
  },
};

export default function StatCard({
  title,
  value,
  icon: Icon,
  change,
  changeType,
  color = 'indigo',
  loading = false,
}) {
  const colors = colorMap[color] || colorMap.indigo;

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-4">
          <LoadingSkeleton className="h-12 w-12 rounded-lg" />
          <div className="flex-1 space-y-2">
            <LoadingSkeleton className="h-4 w-24" />
            <LoadingSkeleton className="h-7 w-32" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl p-5 shadow-sm border border-slate-100 dark:border-slate-700">
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-lg ${colors.bg}`}>
          {Icon && <Icon className={`h-6 w-6 ${colors.icon}`} />}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-slate-500 dark:text-slate-400 truncate">{title}</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
            {value}
          </p>
          {change !== undefined && (
            <div className="flex items-center gap-1 mt-1">
              {changeType === 'up' ? (
                <TrendingUp className="h-3.5 w-3.5 text-green-500" />
              ) : (
                <TrendingDown className="h-3.5 w-3.5 text-red-500" />
              )}
              <span
                className={`text-xs font-medium ${
                  changeType === 'up'
                    ? 'text-green-600 dark:text-green-400'
                    : 'text-red-600 dark:text-red-400'
                }`}
              >
                {change}%
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
