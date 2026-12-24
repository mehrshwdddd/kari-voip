import React from 'react'
import { cn } from '../../lib/utils'
import { StatusIcon, type StatusTone } from './StatusIcon'

interface DetailHeroProps {
  title: React.ReactNode
  tile?: React.ReactNode
  status?: { tone: StatusTone; label: string }
  meta?: React.ReactNode
  amountLabel?: string
  amount?: React.ReactNode
  note?: React.ReactNode
  action?: React.ReactNode
  footer?: React.ReactNode
  className?: string
}

/**
 * Hero block for detail pages: tile, status badge, title, meta line, amount and primary action.
 */
export const DetailHero: React.FC<DetailHeroProps> = ({
  title,
  tile,
  status,
  meta,
  amountLabel,
  amount,
  note,
  action,
  footer,
  className,
}) => {
  return (
    <section
      className={cn(
        'rounded-[24px] border border-slate-200/80 bg-white p-4 shadow-sm dark:border-white/[0.07] dark:bg-[#1E2022]',
        className
      )}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3 md:gap-4">
          {tile && (
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-slate-100 text-slate-600 dark:bg-[#26282B] dark:text-slate-300 md:h-16 md:w-16">
              {tile}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {status && <StatusIcon tone={status.tone} label={status.label} size="badge" />}
              <h2 className="min-w-0 truncate text-base font-black text-slate-900 dark:text-slate-100 md:text-lg">
                {title}
              </h2>
            </div>
            {meta && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                {meta}
              </div>
            )}
          </div>
        </div>

        {(amount !== undefined || note || action) && (
          <div className="flex shrink-0 flex-col items-start gap-2 lg:items-end lg:text-end">
            {amount !== undefined && (
              <div>
                {amountLabel && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{amountLabel}</div>
                )}
                <div className="text-lg font-black tabular-nums text-slate-900 dark:text-slate-100">{amount}</div>
              </div>
            )}
            {note && <div className="text-xs text-slate-500 dark:text-slate-400">{note}</div>}
            {action && <div className="w-full sm:w-auto">{action}</div>}
          </div>
        )}
      </div>
      {footer && <div className="mt-4 border-t border-slate-100 pt-4 dark:border-white/[0.06]">{footer}</div>}
    </section>
  )
}
