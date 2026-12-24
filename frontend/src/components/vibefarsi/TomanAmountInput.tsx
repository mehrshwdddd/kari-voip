import React from 'react'
import { toPersianDigits } from '../../lib/numerals'
import { cn } from '../../lib/utils'

interface TomanAmountInputProps {
  label?: string
  value: number | string
  onChange: (numericValue: number) => void
  placeholder?: string
  className?: string
  showWords?: boolean
}

function normalizeDigits(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[^0-9]/g, '')
}

const ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه']
const TEENS = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده']
const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود']
const HUNDREDS = ['', 'یکصد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد']
const SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون']

function threeDigitsToPersianWords(num: number): string {
  const parts: string[] = []
  const h = Math.floor(num / 100)
  const rem = num % 100
  if (h > 0) parts.push(HUNDREDS[h])
  if (rem >= 10 && rem < 20) {
    parts.push(TEENS[rem - 10])
  } else {
    const t = Math.floor(rem / 10)
    const o = rem % 10
    if (t > 0) parts.push(TENS[t])
    if (o > 0) parts.push(ONES[o])
  }
  return parts.join(' و ')
}

export function numberToPersianTomanWords(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return ''
  const chunks: string[] = []
  let n = Math.floor(num)
  let scaleIdx = 0

  while (n > 0 && scaleIdx < SCALES.length) {
    const part = n % 1000
    if (part > 0) {
      const words = threeDigitsToPersianWords(part)
      chunks.unshift(SCALES[scaleIdx] ? `${words} ${SCALES[scaleIdx]}` : words)
    }
    n = Math.floor(n / 1000)
    scaleIdx++
  }

  return `${chunks.join(' و ')} تومان`
}

/**
 * VibeFarsi-style Toman Currency Input with live Persian thousand separators + Persian words preview.
 */
export const TomanAmountInput: React.FC<TomanAmountInputProps> = ({
  label,
  value,
  onChange,
  placeholder = 'مبلغ به تومان...',
  className,
  showWords = true,
}) => {
  const num = typeof value === 'number' ? value : Number(normalizeDigits(String(value))) || 0
  const formatted = num > 0 ? toPersianDigits(num.toLocaleString('en-US')) : ''
  const words = showWords && num > 0 ? numberToPersianTomanWords(num) : ''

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
          dir="ltr"
          value={formatted}
          placeholder={placeholder}
          onChange={(e) => {
            const digits = normalizeDigits(e.target.value)
            onChange(digits ? Number(digits) : 0)
          }}
          className="min-h-[44px] w-full rounded-2xl border border-slate-200/90 bg-white py-2 pl-14 pr-3.5 text-left text-[13px] font-bold text-slate-900 focus:border-[#8C7BFF] focus:outline-none focus:ring-2 focus:ring-[#8C7BFF]/25 dark:border-white/[0.08] dark:bg-[#141517] dark:text-white"
        />
        <span className="pointer-events-none absolute left-3 text-[11px] font-semibold text-slate-400">
          تومان
        </span>
      </div>
      {words && (
        <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
          {words}
        </p>
      )}
    </div>
  )
}
