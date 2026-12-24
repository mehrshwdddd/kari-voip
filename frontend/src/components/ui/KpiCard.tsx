import React from 'react'
import { cn } from '../../lib/utils'

type KpiTone = 'indigo' | 'emerald' | 'amber' | 'rose' | 'blue' | 'purple' | 'slate'

interface KpiCardProps {
  label: string
  value: React.ReactNode
  unit?: string
  subtitle?: string
  icon?: React.ReactNode
  tone?: KpiTone
  trend?: { label: string; direction?: 'up' | 'down' | 'flat' }
  className?: string
  testId?: string
}

const toneStyles: Record<KpiTone, { value: string; icon: string }> = {
  indigo: {
    value: 'text-[#6D5CE7] dark:text-[#C4BAFF]',
    icon: 'bg-[#8C7BFF]/12 text-[#6D5CE7] dark:bg-[#8C7BFF]/20 dark:text-[#C4BAFF]',
  },
  emerald: {
    value: 'text-emerald-600 dark:text-emerald-400',
    icon: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400',
  },
  amber: {
    value: 'text-amber-600 dark:text-amber-400',
    icon: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400',
  },
  rose: {
    value: 'text-rose-600 dark:text-rose-400',
    icon: 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400',
  },
  blue: {
    value: 'text-blue-600 dark:text-blue-400',
    icon: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400',
  },
  purple: {
    value: 'text-purple-600 dark:text-purple-400',
    icon: 'bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400',
  },
  slate: {
    value: 'text-slate-800 dark:text-slate-100',
    icon: 'bg-slate-100 text-slate-600 dark:bg-[#26282B] dark:text-slate-300',
  },
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  unit,
  subtitle,
  icon,
  tone = 'slate',
  trend,
  className,
  testId,
}) => {
  const styles = toneStyles[tone]
  return (
    <div
      data-testid={testId}
      className={cn(
        'flex items-center justify-between gap-3 rounded-[24px] border border-slate-200/80 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-white/[0.07] dark:bg-[#1E2022]',
        className
      )}
    >
      <div className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">{label}</span>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5">
          <span className={cn('text-xl font-black tabular-nums leading-tight sm:text-2xl', styles.value)}>
            {value}
          </span>
          {unit && <span className="text-[11px] font-bold text-slate-400">{unit}</span>}
        </div>
        {subtitle && (
          <span className="mt-1 block truncate text-[11px] text-slate-400 dark:text-slate-500">{subtitle}</span>
        )}
        {trend && (
          <span
            className={cn(
              'mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold',
              trend.direction === 'down'
                ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-300'
                : trend.direction === 'flat'
                  ? 'bg-slate-100 text-slate-600 dark:bg-[#26282B] dark:text-slate-300'
                  : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-300'
            )}
          >
            {trend.label}
          </span>
        )}
      </div>
      {icon && (
        <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', styles.icon)}>
          {icon}
        </div>
      )}
    </div>
  )
}
