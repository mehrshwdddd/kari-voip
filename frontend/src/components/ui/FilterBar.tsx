import React, { useEffect, useState } from 'react'
import { Filter, X } from 'lucide-react'
import { cn } from '../../lib/utils'

export interface ActiveFilterChip {
  key: string
  label: string
  onRemove: () => void
}

interface FilterBarProps {
  children: React.ReactNode
  activeChips?: ActiveFilterChip[]
  onClearAll?: () => void
  resultCount?: number
  className?: string
}

/**
 * Filter bar: inline on desktop, bottom-sheet on phones, with active filter chips.
 */
export const FilterBar: React.FC<FilterBarProps> = ({
  children,
  activeChips = [],
  onClearAll,
  resultCount,
  className,
}) => {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  return (
    <div className={cn('space-y-2.5', className)} data-testid="filter-bar">
      <div className="hidden rounded-[24px] border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/[0.07] dark:bg-[#1E2022]/70 md:block">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>
      </div>

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 shadow-sm dark:border-white/[0.1] dark:bg-[#1E2022] dark:text-slate-200 md:hidden"
      >
        <Filter className="h-4 w-4" />
        فیلترها
        {activeChips.length > 0 && (
          <span className="rounded-full bg-[#8C7BFF]/15 px-2 py-0.5 text-[10px] font-black text-[#6D5CE7] dark:text-[#C4BAFF]">
            {activeChips.length}
          </span>
        )}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-[115] bg-slate-950/50 backdrop-blur-[2px] md:hidden"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="فیلترها"
            className="fixed inset-x-0 bottom-0 z-[120] max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-slate-200 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl dark:border-white/[0.08] dark:bg-[#1E2022] md:hidden"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-[#303338]" />
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-black text-slate-900 dark:text-slate-100">فیلتر و جستجو</span>
              <button
                type="button"
                aria-label="بستن فیلترها"
                onClick={() => setOpen(false)}
                className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-500 dark:bg-[#26282B] dark:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3">{children}</div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-4 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full bg-[#8C7BFF] text-xs font-bold text-white"
            >
              مشاهده نتایج
            </button>
          </div>
        </>
      )}

      {(activeChips.length > 0 || resultCount !== undefined) && (
        <div className="flex flex-wrap items-center gap-2">
          {resultCount !== undefined && (
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {resultCount.toLocaleString('fa-IR')} نتیجه
            </span>
          )}
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.onRemove}
              aria-label={`حذف فیلتر ${chip.label}`}
              className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full border border-[#8C7BFF]/30 bg-[#8C7BFF]/10 px-3 text-[11px] font-bold text-[#6D5CE7] transition-colors hover:bg-[#8C7BFF]/20 dark:text-[#C4BAFF]"
            >
              <span>{chip.label}</span>
              <X className="h-3 w-3" />
            </button>
          ))}
          {activeChips.length > 0 && onClearAll && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-[11px] font-bold text-rose-600 hover:underline dark:text-rose-400"
            >
              پاک کردن همه
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export const FilterChips: React.FC<{ chips: ActiveFilterChip[]; onClearAll?: () => void }> = ({
  chips,
  onClearAll,
}) => {
  if (chips.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onRemove}
          aria-label={`حذف فیلتر ${chip.label}`}
          className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full border border-[#8C7BFF]/30 bg-[#8C7BFF]/10 px-3 text-[11px] font-bold text-[#6D5CE7] dark:text-[#C4BAFF]"
        >
          <span>{chip.label}</span>
          <X className="h-3 w-3" />
        </button>
      ))}
      {onClearAll && (
        <button type="button" onClick={onClearAll} className="text-[11px] font-bold text-rose-600 hover:underline">
          پاک کردن همه
        </button>
      )}
    </div>
  )
}
