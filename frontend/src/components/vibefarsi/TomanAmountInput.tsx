import React from 'react'
import { toPersianDigits } from '../../lib/numerals'
import { cn } from '../../lib/utils'

interface TomanAmountInputProps {
  label?: string
  value: number | string
  onChange: (numericValue: number) => void
  placeholder?: string
  className?: string
}

function normalizeDigits(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[^0-9]/g, '')
}

/**
 * VibeFarsi-style Toman Currency Input with live Persian thousand separators.
 */
export const TomanAmountInput: React.FC<TomanAmountInputProps> = ({
  label,
  value,
  onChange,
  placeholder = 'مبلغ به تومان...',
  className,
}) => {
  const num = typeof value === 'number' ? value : Number(normalizeDigits(String(value))) || 0
  const formatted = num > 0 ? toPersianDigits(num.toLocaleString('en-US')) : ''

  return (
    <div className={cn('space-y-1.5', className)} dir="rtl">
      {label && (
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <input
          type="text"
          inputMode="numeric"
          value={formatted}
          placeholder={placeholder}
          onChange={(e) => {
            const digits = normalizeDigits(e.target.value)
            onChange(digits ? Number(digits) : 0)
          }}
          className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-16 pr-3.5 py-2 text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
        <span className="pointer-events-none absolute left-3 text-xs font-semibold text-slate-400">
          تومان
        </span>
      </div>
    </div>
  )
}
