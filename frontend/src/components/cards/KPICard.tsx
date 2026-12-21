import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import type { ReactNode } from 'react';

interface KPICardProps {
  title: string;
  value: string | number;
  change?: number;
  icon: ReactNode;
  /** Older callers still pass these. Every tile now shares one look. */
  bgColor?: string;
  accent?: 'indigo' | 'green' | 'purple' | 'amber' | 'sky' | 'rose' | 'emerald' | 'orange';
}

export default function KPICard({
  title,
  value,
  change,
  icon,
}: KPICardProps) {
  const isPositive = (change ?? 0) >= 0;

  return (
    <div className="bg-white dark:bg-dark-card rounded-2xl border border-gray-200 dark:border-gray-800 p-5">
      <div className="flex items-start justify-between mb-4">
        <div className="rounded-lg bg-primary-50 p-2.5 dark:bg-primary-950 [&_svg]:h-5 [&_svg]:w-5 [&_svg]:!text-primary-600 dark:[&_svg]:!text-primary-400">{icon}</div>
        {change !== undefined && (
          <div
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold ${
              isPositive
                ? 'bg-green-50 dark:bg-gray-900 text-green-700 dark:text-green-400'
                : 'bg-red-50 dark:bg-gray-900 text-red-700 dark:text-red-400'
            }`}
          >
            {isPositive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {Math.abs(change)}%
          </div>
        )}
      </div>
      <p className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">{title}</p>
      <p className="text-3xl font-bold tabular-nums tracking-tight text-gray-900 dark:text-white">{value}</p>
    </div>
  );
}
