import React from 'react'
import { cn } from '../../lib/utils'
import { StatusIcon, type StatusTone } from './StatusIcon'

interface ListRowProps {
  tone?: StatusTone
  statusLabel?: string
  title: React.ReactNode
  meta?: React.ReactNode
  end?: React.ReactNode
  className?: string
}

export const ListRow: React.FC<ListRowProps> = ({ tone, statusLabel, title, meta, end, className }) => {
  return (
    <li
      className={cn(
        'flex items-end gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-[#26282B] md:rounded-3xl',
        className
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {tone && <StatusIcon tone={tone} label={statusLabel} size="icon" />}
          <span className="min-w-0 text-sm font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
            {title}
          </span>
        </div>
        {meta && <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">{meta}</div>}
      </div>
      {end && <div className="shrink-0">{end}</div>}
    </li>
  )
}
