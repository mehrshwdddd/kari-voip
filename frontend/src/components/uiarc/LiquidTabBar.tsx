import React from 'react'
import { motion } from 'framer-motion'
import { toPersianDigits } from '../../lib/numerals'
import { cn } from '../../lib/utils'

export interface LiquidTabItem {
  id: string
  label: string
  icon?: React.ReactNode
  badge?: number
}

interface LiquidTabBarProps {
  items: LiquidTabItem[]
  activeId: string
  onChange: (id: string) => void
  layoutId?: string
  className?: string
}

/**
 * RTL liquid tab bar. Stays on one horizontal scrollable row on phones so
 * multi-tab pages never turn into tall stacked blocks.
 */
export const LiquidTabBar: React.FC<LiquidTabBarProps> = ({
  items,
  activeId,
  onChange,
  layoutId = 'liquid-tab-lens',
  className,
}) => {
  return (
    <div
      role="tablist"
      dir="rtl"
      className={cn(
        'flex w-full max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-slate-200/80 bg-slate-100/80 p-1 backdrop-blur-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:border-white/[0.07] dark:bg-[#1E2022]/90 md:inline-flex md:w-auto',
        className
      )}
    >
      {items.map((item) => {
        const isActive = item.id === activeId
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(item.id)}
            className={cn(
              'relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-[11px] font-bold transition-colors cursor-pointer select-none sm:px-3.5 sm:text-xs sm:font-extrabold',
              isActive
                ? 'text-white'
                : 'text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.05] dark:hover:text-white'
            )}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-gradient-to-l from-[#8C7BFF] to-[#6D5CE7] shadow-[0_6px_18px_rgba(140,123,255,0.35)]"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {item.icon}
              <span>{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none',
                    isActive
                      ? 'bg-white/25 text-white'
                      : 'bg-[#8C7BFF]/15 text-[#6D5CE7] dark:text-[#C4BAFF]'
                  )}
                >
                  {toPersianDigits(item.badge)}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
