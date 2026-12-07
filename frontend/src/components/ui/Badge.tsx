import React from 'react'
import { cn } from '../../lib/utils'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral'
  size?: 'sm' | 'md'
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'neutral',
  size = 'md',
  children,
  ...props
}) => {
  const variantStyles = {
    primary: 'bg-[#8C7BFF]/12 text-[#6D5CE7] border-[#8C7BFF]/30 dark:bg-[#8C7BFF]/18 dark:text-[#C4BAFF] dark:border-[#8C7BFF]/35',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-[#D9FF66]/15 dark:text-[#D9FF66] dark:border-[#D9FF66]/35',
    warning: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/30',
    danger: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#26282B] dark:text-slate-300 dark:border-white/[0.08]',
  }

  const sizeStyles = {
    sm: 'px-2 py-0.5 text-[11px]',
    md: 'px-2.5 py-1 text-xs',
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-medium rounded-full border',
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}
