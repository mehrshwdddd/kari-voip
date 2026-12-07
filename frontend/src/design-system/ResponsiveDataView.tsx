import React from 'react'
import { Card, Skeleton } from '@heroui/react'
import { cn } from '../lib/utils'

export interface DataColumn<T> {
  key: string
  label: string
  align?: 'start' | 'center' | 'end'
  render: (item: T) => React.ReactNode
}

interface ResponsiveDataViewProps<T extends { id: string | number }> {
  items: T[]
  columns: DataColumn<T>[]
  isLoading?: boolean
  emptyState: React.ReactNode
  renderMobileCard: (item: T) => React.ReactNode
  onRowClick?: (item: T) => void
  ariaLabel: string
}

/**
 * Enterprise Responsive Data View (HeroUI v3):
 * - Desktop (>=768px): Clean semantic RTL table with sticky header, hover highlight, and zero invalid DOM nesting
 * - Mobile (<768px): Tactile HeroUI v3 Cards stacked cleanly with zero horizontal scroll
 */
export function ResponsiveDataView<T extends { id: string | number }>({
  items,
  columns,
  isLoading = false,
  emptyState,
  renderMobileCard,
  onRowClick,
  ariaLabel,
}: ResponsiveDataViewProps<T>) {
  if (isLoading) {
    return (
      <div className="space-y-3 p-4">
        {[1, 2, 3, 4].map((n) => (
          <Skeleton key={n} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return <div className="p-6">{emptyState}</div>
  }

  const alignClass = (align?: 'start' | 'center' | 'end') =>
    align === 'center' ? 'text-center' : align === 'end' ? 'text-left' : 'text-right'

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <table aria-label={ariaLabel} className="w-full border-collapse text-right">
          <thead>
            <tr className="border-b border-slate-200/80 dark:border-white/[0.06] bg-slate-50/90 dark:bg-[#232528]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    'px-4 py-3.5 text-xs font-extrabold text-slate-600 dark:text-slate-300 first:rounded-r-2xl last:rounded-l-2xl whitespace-nowrap',
                    alignClass(col.align)
                  )}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-white/[0.05]">
            {items.map((item) => (
              <tr
                key={String(item.id)}
                onClick={() => onRowClick?.(item)}
                className={cn(
                  'transition-colors',
                  onRowClick
                    ? 'cursor-pointer hover:bg-slate-50/90 dark:hover:bg-[#8C7BFF]/[0.07]'
                    : 'hover:bg-slate-50/60 dark:hover:bg-white/[0.03]'
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'px-4 py-3.5 text-xs text-slate-800 dark:text-slate-200',
                      alignClass(col.align)
                    )}
                  >
                    {col.render(item)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Touch-Friendly HeroUI Cards */}
      <div className="space-y-3 md:hidden">
        {items.map((item) => (
          <Card
            key={String(item.id)}
            onClick={() => onRowClick?.(item)}
            className={cn(
              'w-full border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs transition-transform active:scale-[0.99]',
              onRowClick && 'cursor-pointer'
            )}
          >
            <Card.Content className="p-4 text-right">{renderMobileCard(item)}</Card.Content>
          </Card>
        ))}
      </div>
    </>
  )
}
