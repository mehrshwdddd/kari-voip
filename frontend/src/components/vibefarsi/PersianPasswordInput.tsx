import React, { useState } from 'react'
import {
  EyeIcon,
  EyeSlashIcon,
  LockClosedIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline'
import { cn } from '../../lib/utils'

interface PersianPasswordInputProps {
  label?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  required?: boolean
  showStrength?: boolean
  className?: string
}

function evaluateStrength(pwd: string): { score: number; label: string; color: string } {
  if (!pwd) return { score: 0, label: '', color: 'bg-slate-200' }
  let score = 0
  if (pwd.length >= 8) score++
  if (pwd.length >= 12) score++
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++
  if (/[0-9]/.test(pwd) || /[^A-Za-z0-9]/.test(pwd)) score++

  if (score <= 1) return { score: 1, label: 'ضعیف', color: 'bg-rose-500' }
  if (score === 2) return { score: 2, label: 'متوسط', color: 'bg-amber-500' }
  if (score === 3) return { score: 3, label: 'خوب', color: 'bg-blue-500' }
  return { score: 4, label: 'بسیار قوی و امن', color: 'bg-emerald-500' }
}

/**
 * VibeFarsi Password Component:
 * - RTL-aligned Persian label + LTR password input
 * - Show/Hide visibility toggle
 * - CapsLock active warning in Persian
 * - Optional 4-segment strength meter
 */
export const PersianPasswordInput: React.FC<PersianPasswordInputProps> = ({
  label = 'رمز عبور',
  value,
  onChange,
  placeholder = '••••••••',
  required = false,
  showStrength = false,
  className,
}) => {
  const [visible, setVisible] = useState(false)
  const [capsLock, setCapsLock] = useState(false)

  const handleKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLock(e.getModifierState('CapsLock'))
  }

  const strength = evaluateStrength(value)

  return (
    <div className={cn('space-y-1.5', className)} dir="rtl">
      {label && (
        <div className="flex items-center justify-between">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            {label} {required && <span className="text-rose-500">*</span>}
          </label>
          {capsLock && (
            <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400">
              <ExclamationTriangleIcon className="h-3.5 w-3.5" />
              کلید Caps Lock روشن است
            </span>
          )}
        </div>
      )}

      <div className="relative">
        <LockClosedIcon className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type={visible ? 'text' : 'password'}
          dir="ltr"
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyEvent}
          onKeyUp={handleKeyEvent}
          placeholder={placeholder}
          className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 pr-10 pl-11 py-2.5 text-sm text-left text-slate-900 dark:text-white outline-none transition-colors focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900"
        />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'پنهان کردن رمز عبور' : 'نمایش رمز عبور'}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-700 hover:text-slate-700 dark:hover:text-white cursor-pointer"
        >
          {visible ? <EyeSlashIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
        </button>
      </div>

      {showStrength && value.length > 0 && (
        <div className="space-y-1 pt-0.5">
          <div className="grid grid-cols-4 gap-1">
            {[1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className={cn(
                  'h-1 rounded-full transition-colors',
                  idx <= strength.score ? strength.color : 'bg-slate-200 dark:bg-slate-700'
                )}
              />
            ))}
          </div>
          <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
            قدرت رمز عبور: {strength.label}
          </div>
        </div>
      )}
    </div>
  )
}
