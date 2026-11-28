import React, { useRef } from 'react'
import { cn } from '../../lib/utils'

interface PersianOtpInputProps {
  value: string
  onChange: (value: string) => void
  length?: number
  className?: string
}

function normalizeDigits(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[^0-9]/g, '')
}

/**
 * VibeFarsi-style 6-digit Persian/RTL-safe OTP Input with paste & keyboard auto-advance.
 */
export const PersianOtpInput: React.FC<PersianOtpInputProps> = ({
  value,
  onChange,
  length = 6,
  className,
}) => {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])
  const digits = normalizeDigits(value).slice(0, length).padEnd(length, ' ').split('')

  const handleChange = (idx: number, raw: string) => {
    const clean = normalizeDigits(raw)
    if (!clean) {
      const next = digits.map((ch, i) => (i === idx ? '' : ch.trim())).join('')
      onChange(next)
      return
    }

    if (clean.length > 1) {
      onChange(clean.slice(0, length))
      const focusIdx = Math.min(length - 1, clean.length - 1)
      inputsRef.current[focusIdx]?.focus()
      return
    }

    const nextArr = digits.map((ch, i) => (i === idx ? clean[0] : ch.trim()))
    onChange(nextArr.join(''))
    if (idx < length - 1) {
      inputsRef.current[idx + 1]?.focus()
    }
  }

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx].trim() && idx > 0) {
      inputsRef.current[idx - 1]?.focus()
    }
  }

  return (
    <div className={cn('flex items-center justify-center gap-2', className)} dir="ltr">
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el
          }}
          type="text"
          inputMode="numeric"
          maxLength={length}
          value={digit.trim()}
          onChange={(e) => handleChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          className="h-12 w-11 rounded-xl border border-slate-200 bg-white text-center font-mono text-lg font-bold text-slate-900 transition-colors focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      ))}
    </div>
  )
}
