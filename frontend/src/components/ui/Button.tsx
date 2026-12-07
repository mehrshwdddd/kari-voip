import React from 'react'
import { cn } from '../../lib/utils'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  isLoading?: boolean
  icon?: React.ReactNode
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      icon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center gap-2 font-bold rounded-full transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none cursor-pointer'

    const sizeStyles = {
      sm: 'px-3.5 py-1.5 text-xs min-h-[36px]',
      md: 'px-5 py-2.5 text-sm min-h-[42px]',
      lg: 'px-6 py-3 text-base min-h-[48px]',
    }

    const variantStyles = {
      primary:
        'bg-[#8C7BFF] text-white hover:bg-[#7A68F5] focus:ring-[#8C7BFF] shadow-[0_6px_20px_rgba(140,123,255,0.28)]',
      secondary:
        'bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-[#26282B] dark:text-slate-100 dark:hover:bg-[#303338] dark:border dark:border-white/[0.07] focus:ring-[#8C7BFF]',
      outline:
        'border border-slate-300 bg-transparent text-slate-700 hover:bg-slate-50 dark:border-white/[0.12] dark:text-slate-200 dark:hover:bg-[#26282B] dark:hover:border-[#D9FF66]/45 focus:ring-[#8C7BFF]',
      ghost:
        'bg-transparent text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#26282B] focus:ring-[#8C7BFF]',
      danger:
        'bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-500 shadow-sm shadow-rose-500/20',
    }

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, sizeStyles[size], variantStyles[variant], className)}
        {...props}
      >
        {isLoading ? (
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8v8H4z"
            />
          </svg>
        ) : (
          icon
        )}
        <span>{children}</span>
      </button>
    )
  }
)
Button.displayName = 'Button'
