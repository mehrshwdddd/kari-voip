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
 * 100% RTL-native Liquid Glass Tab Bar (inspired by UIArc liquid-tab-bar):
 * Uses Framer Motion shared `layoutId` spring lens so it glides smoothly in RTL without physical clip-path bugs.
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
        'inline-flex flex-wrap items-center gap-1 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-slate-100/85 dark:bg-slate-800/75 p-1 backdrop-blur-xl',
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
              'relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer select-none',
              isActive
                ? 'text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            )}
          >
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-blue-600 shadow-sm"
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
                      : 'bg-blue-600/12 text-blue-600 dark:text-blue-400'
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
