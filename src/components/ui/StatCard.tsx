import type { LucideIcon } from 'lucide-react';
import { GlowCard } from './GlowCard.tsx';

interface StatCardProps {
  label: string;
  value: number | string;
  hint?: string;
  icon?: LucideIcon;
  tone?: 'neutral' | 'blue' | 'amber' | 'sky' | 'emerald';
}

const TONE_MAP = {
  neutral: {
    value: 'text-[#0F172A] dark:text-white',
    iconBg: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    accent: 'bg-slate-400 dark:bg-slate-500',
  },
  blue: {
    value: 'text-[#1D4ED8] dark:text-blue-400',
    iconBg: 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/70 dark:text-blue-400',
    accent: 'bg-[#2563EB] dark:bg-blue-400',
  },
  amber: {
    value: 'text-[#B45309] dark:text-amber-400',
    iconBg: 'bg-amber-50 text-[#B45309] dark:bg-amber-950/70 dark:text-amber-400',
    accent: 'bg-[#B45309] dark:bg-amber-400',
  },
  sky: {
    value: 'text-sky-700 dark:text-sky-400',
    iconBg: 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-400',
    accent: 'bg-sky-600 dark:bg-sky-400',
  },
  emerald: {
    value: 'text-[#15803D] dark:text-emerald-400',
    iconBg: 'bg-emerald-50 text-[#15803D] dark:bg-emerald-950/70 dark:text-emerald-400',
    accent: 'bg-[#15803D] dark:bg-emerald-400',
  },
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'neutral',
}: StatCardProps) {
  const styles = TONE_MAP[tone];

  return (
    <GlowCard className="p-4 sm:p-5 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full shrink-0 ${styles.accent}`}
          />
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300 leading-snug">
            {label}
          </p>
        </div>
        {Icon && (
          <span
            className={`w-9 h-9 rounded-[8px] flex items-center justify-center shrink-0 ${styles.iconBg}`}
          >
            <Icon className="w-5 h-5" />
          </span>
        )}
      </div>
      <p
        className={`mt-3 font-sans tabular-nums text-[28px] font-semibold leading-tight tracking-tight ${styles.value}`}
      >
        {value}
      </p>
      {hint && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-snug">
          {hint}
        </p>
      )}
    </GlowCard>
  );
}
