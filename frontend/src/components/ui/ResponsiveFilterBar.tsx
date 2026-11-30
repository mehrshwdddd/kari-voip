import React, { useState } from 'react'
import { Button } from '@heroui/react'
import { MagnifyingGlassIcon, FunnelIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { ResponsiveOverlay } from '../../design-system/ResponsiveOverlay'

interface ResponsiveFilterBarProps {
  searchValue: string
  onSearchChange: (val: string) => void
  searchPlaceholder?: string
  activeFilterCount?: number
  onClearFilters?: () => void
  children: React.ReactNode
}

/**
 * Mobile-First Search + Filter Bar:
 * - Desktop (>=640px): Inline search + filter selects side by side
 * - Mobile (<640px): Search input + ICON-ONLY Filter button (no text!) that opens a Bottom-Sheet Drawer from the bottom
 */
export const ResponsiveFilterBar: React.FC<ResponsiveFilterBarProps> = ({
  searchValue,
  onSearchChange,
  searchPlaceholder = 'جستجو...',
  activeFilterCount = 0,
  onClearFilters,
  children,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false)

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 sm:p-4" dir="rtl">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 pr-10 pl-3.5 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
          />
        </div>

        {/* Mobile Icon-Only Filter Trigger (Opens Bottom Sheet) */}
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label="فیلتر پیشرفته"
          className="relative flex sm:hidden h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 active:scale-95 transition-all cursor-pointer"
        >
          <FunnelIcon className="h-5 w-5" />
          {activeFilterCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-[10px] font-black text-white">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* Desktop Inline Filters */}
        <div className="hidden sm:flex items-center gap-2.5">{children}</div>
      </div>

      {/* Mobile Bottom-Sheet Filter Drawer */}
      <ResponsiveOverlay
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="فیلترهای نمایش"
        description="گزینه‌های مورد نظر را انتخاب و اعمال نمایید."
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            {onClearFilters && activeFilterCount > 0 ? (
              <Button
                variant="ghost"
                onPress={() => {
                  onClearFilters()
                  setSheetOpen(false)
                }}
              >
                <XMarkIcon className="h-4 w-4" />
                حذف فیلترها
              </Button>
            ) : (
              <span />
            )}
            <Button variant="primary" onPress={() => setSheetOpen(false)}>
              اعمال فیلتر
            </Button>
          </div>
        }
      >
        <div className="space-y-3">{children}</div>
      </ResponsiveOverlay>
    </div>
  )
}
