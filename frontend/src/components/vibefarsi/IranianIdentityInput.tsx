import React from 'react'
import { CheckCircle2, AlertCircle } from 'lucide-react'
import { cn } from '../../lib/utils'

type IdentityKind = 'national_id' | 'sheba' | 'mobile' | 'card'

interface IranianIdentityInputProps {
  kind: IdentityKind
  label?: string
  value: string
  onChange: (value: string) => void
  className?: string
}

function normalize(raw: string): string {
  return raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
}

export function isValidIranianNationalId(code: string): boolean {
  const digits = normalize(code).replace(/[^0-9]/g, '')
  if (!/^\d{10}$/.test(digits) || /^(\d)\1{9}$/.test(digits)) return false
  let sum = 0
  for (let i = 0; i < 9; i++) {
    sum += Number(digits[i]) * (10 - i)
  }
  const rem = sum % 11
  const check = Number(digits[9])
  return rem < 2 ? check === rem : check === 11 - rem
}

export function validateIranianIdentity(kind: IdentityKind, value: string): boolean {
  const clean = normalize(value).trim()
  if (!clean) return true
  if (kind === 'national_id') return isValidIranianNationalId(clean)
  if (kind === 'mobile') return /^09\d{9}$/.test(clean.replace(/[^0-9]/g, ''))
  if (kind === 'sheba') return /^IR\d{24}$/i.test(clean.replace(/\s+/g, ''))
  if (kind === 'card') return /^\d{16}$/.test(clean.replace(/[^0-9]/g, ''))
  return true
}

const PLACEHOLDERS: Record<IdentityKind, string> = {
  national_id: 'کد ملی ۱۰ رقمی (مثلاً 0012345678)',
  sheba: 'IRxxxxxxxxxxxxxxxxxxxxxxxx',
  mobile: '09121234567',
  card: '6037-9919-0000-0000',
}

/**
 * VibeFarsi-style Iranian Identity / Banking Input with official checksum & format validation.
 */
export const IranianIdentityInput: React.FC<IranianIdentityInputProps> = ({
  kind,
  label,
  value,
  onChange,
  className,
}) => {
  const hasValue = value.trim().length > 0
  const valid = validateIranianIdentity(kind, value)

  return (
    <div className={cn('space-y-1.5', className)} dir="rtl">
      {label && (
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <input
          dir="ltr"
          type="text"
          value={value}
          placeholder={PLACEHOLDERS[kind]}
          onChange={(e) => onChange(normalize(e.target.value))}
          className={cn(
            'w-full min-h-[44px] rounded-xl border bg-white px-3.5 py-2 text-right font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-white',
            hasValue && !valid
              ? 'border-rose-400 focus:ring-rose-500/20'
              : 'border-slate-200 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-slate-700'
          )}
        />
        {hasValue && (
          <span className="pointer-events-none absolute left-3">
            {valid ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-500" />
            )}
          </span>
        )}
      </div>
    </div>
  )
}
