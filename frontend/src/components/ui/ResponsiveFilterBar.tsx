import React, { useState } from 'react'
import { Button, SearchField } from '@heroui/react'
import { FunnelIcon, XMarkIcon } from '@heroicons/react/24/outline'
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
 * Mobile-First Search (HeroUI v3 SearchField) + Filter Bar:
 * - Desktop (>=640px): Inline SearchField + filter selects side by side
 * - Mobile (<640px): SearchField + ICON-ONLY Filter button that opens a Bottom-Sheet Drawer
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
    <div
      className="rounded-[24px] border border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#1E2022] p-3 sm:p-4"
      dir="rtl"
    >
      <div className="flex items-center gap-2">
        <SearchField
          fullWidth
          value={searchValue}
          onChange={onSearchChange}
          aria-label={searchPlaceholder}
          className="flex-1"
        >
          <SearchField.Group className="min-h-[42px] rounded-full border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#141517]">
            <SearchField.SearchIcon />
            <SearchField.Input placeholder={searchPlaceholder} className="text-xs" />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>

        {/* Mobile Icon-Only Filter Trigger (Opens Bottom Sheet) */}
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          aria-label="فیلتر پیشرفته"
          className="relative flex sm:hidden h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#232528] text-slate-700 dark:text-slate-200 active:scale-95 transition-all cursor-pointer"
        >
          <FunnelIcon className="h-5 w-5" />
          {activeFilterCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#D9FF66] text-[10px] font-black text-[#141517]">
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
