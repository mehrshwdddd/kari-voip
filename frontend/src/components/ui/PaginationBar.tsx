import React from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline'
import { toPersianDigits } from '../../lib/numerals'
import { cn } from '../../lib/utils'

interface PaginationBarProps {
  currentPage: number
  lastPage: number
  total?: number
  perPage?: number
  onPageChange: (page: number) => void
}

/**
 * Reusable RTL Persian Pagination Component
 */
export const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  lastPage,
  total,
  onPageChange,
}) => {
  if (!lastPage || lastPage <= 1) {
    if (!total) return null
    return (
      <div className="flex items-center justify-between px-4 py-3 text-[11px] text-slate-400 border-t border-slate-100 dark:border-slate-800" dir="rtl">
        <span>مجموع رکوردها: {toPersianDigits(total)} مورد</span>
        <span>صفحه ۱ از ۱</span>
      </div>
    )
  }

  const pages: number[] = []
  const start = Math.max(1, currentPage - 2)
  const end = Math.min(lastPage, currentPage + 2)
  for (let p = start; p <= end; p++) pages.push(p)

  return (
    <div
      aria-label="صفحه‌بندی لیست"
      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 dark:border-slate-800"
      dir="rtl"
    >
      <div className="text-xs text-slate-500 dark:text-slate-400">
        صفحه <span className="font-extrabold text-slate-800 dark:text-white">{toPersianDigits(currentPage)}</span> از{' '}
        <span className="font-extrabold text-slate-800 dark:text-white">{toPersianDigits(lastPage)}</span>
        {typeof total === 'number' && (
          <span className="mr-2 text-[11px] text-slate-400">
            ({toPersianDigits(total)} مورد)
          </span>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="صفحه قبل"
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:border-blue-500 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronRightIcon className="h-4 w-4" />
        </button>

        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            className={cn(
              'flex h-8 min-w-[32px] px-2 items-center justify-center rounded-xl text-xs font-extrabold transition-colors cursor-pointer',
              p === currentPage
                ? 'bg-blue-600 text-white shadow-xs'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            )}
          >
            {toPersianDigits(p)}
          </button>
        ))}

        <button
          type="button"
          disabled={currentPage >= lastPage}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="صفحه بعد"
          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 disabled:opacity-40 hover:border-blue-500 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeftIcon className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
