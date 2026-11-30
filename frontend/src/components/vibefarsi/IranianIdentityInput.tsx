import React from 'react'
import {
  CheckCircleIcon,
  ExclamationCircleIcon,
  DevicePhoneMobileIcon,
  IdentificationIcon,
  CreditCardIcon,
} from '@heroicons/react/24/outline'
import { cn } from '../../lib/utils'

type IdentityKind = 'national_id' | 'sheba' | 'mobile' | 'card'

interface IranianIdentityInputProps {
  kind: IdentityKind
  label?: string
  value: string
  onChange: (value: string) => void
  required?: boolean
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

export function isValidIranianSheba(sheba: string): boolean {
  const clean = normalize(sheba).toUpperCase().replace(/[^A-Z0-9]/g, '')
  const full = clean.startsWith('IR') ? clean : `IR${clean}`
  if (!/^IR\d{24}$/.test(full)) return false
  const rearranged = `${full.slice(4)}1827${full.slice(2, 4)}`
  let remainder = 0
  for (const ch of rearranged) {
    remainder = (remainder * 10 + Number(ch)) % 97
  }
  return remainder === 1
}

function detectIranianCarrier(phone: string): string | null {
  if (phone.length < 4) return null
  const prefix = phone.slice(0, 4)
  if (['0910', '0911', '0912', '0913', '0914', '0915', '0916', '0917', '0918', '0919', '0990', '0991', '0992', '0993'].includes(prefix)) {
    return 'همراه اول'
  }
  if (['0930', '0933', '0935', '0936', '0937', '0938', '0939', '0901', '0902', '0903', '0904', '0905'].includes(prefix)) {
    return 'ایرانسل'
  }
  if (['0920', '0921', '0922', '0923'].includes(prefix)) {
    return 'رایتل'
  }
  if (['0998'].includes(prefix)) {
    return 'شاتل موبایل'
  }
  return null
}

/**
 * VibeFarsi Identity & Banking Input:
 * - Converts Persian/Arabic digits automatically
 * - Detects Iranian mobile carrier live (MCI / Irancell / Rightel / Shatel)
 * - Validates Iranian National ID (کد ملی ۱۰ رقمی) and Sheba (IR + 24 digits)
 */
export const IranianIdentityInput: React.FC<IranianIdentityInputProps> = ({
  kind,
  label,
  value,
  onChange,
  required = false,
  className,
}) => {
  const clean = normalize(value).replace(/[^0-9A-Za-z]/g, '')

  const isValid =
    clean.length === 0
      ? null
      : kind === 'national_id'
        ? isValidIranianNationalId(clean)
        : kind === 'sheba'
          ? isValidIranianSheba(clean)
          : kind === 'mobile'
            ? /^09\d{9}$/.test(clean)
            : /^\d{16}$/.test(clean)

  const carrier = kind === 'mobile' ? detectIranianCarrier(clean) : null

  const placeholders: Record<IdentityKind, string> = {
    national_id: '۰۰۱۲۳۴۵۶۷۸',
    sheba: 'IR062960000000100324200001',
    mobile: '09123456789',
    card: '6037997500000000',
  }

  const maxLengths: Record<IdentityKind, number> = {
    national_id: 10,
    sheba: 26,
    mobile: 11,
    card: 16,
  }

  const IconComp =
    kind === 'mobile'
      ? DevicePhoneMobileIcon
      : kind === 'national_id'
        ? IdentificationIcon
        : CreditCardIcon

  return (
    <div className={cn('space-y-1.5', className)} dir="rtl">
      {(label || carrier) && (
        <div className="flex items-center justify-between">
          {label && (
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              {label} {required && <span className="text-rose-500">*</span>}
            </label>
          )}
          {carrier && (
            <span className="rounded-md bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 text-[10px] font-extrabold text-blue-600 dark:text-blue-400">
              {carrier}
            </span>
          )}
        </div>
      )}

      <div className="relative flex items-center">
        <IconComp className="pointer-events-none absolute right-3.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          inputMode={kind === 'sheba' ? 'text' : 'numeric'}
          dir="ltr"
          required={required}
          maxLength={maxLengths[kind]}
          value={value}
          onChange={(e) => {
            const norm = normalize(e.target.value)
            const filtered =
              kind === 'sheba'
                ? norm.toUpperCase().replace(/[^IR0-9]/g, '')
                : norm.replace(/[^0-9]/g, '')
            onChange(filtered)
          }}
          placeholder={placeholders[kind]}
          className={cn(
            'w-full min-h-[44px] rounded-xl border bg-slate-50 dark:bg-slate-800/80 pr-10 pl-10 py-2.5 text-left font-mono text-sm text-slate-900 dark:text-white outline-none transition-colors focus:bg-white dark:focus:bg-slate-900',
            isValid === false
              ? 'border-rose-400 focus:border-rose-500'
              : isValid === true
                ? 'border-emerald-500 focus:border-emerald-500'
                : 'border-slate-200 dark:border-slate-700 focus:border-blue-500'
          )}
        />
        {isValid !== null && (
          <span className="pointer-events-none absolute left-3">
            {isValid ? (
              <CheckCircleIcon className="h-4 w-4 text-emerald-500" />
            ) : (
              <ExclamationCircleIcon className="h-4 w-4 text-rose-500" />
            )}
          </span>
        )}
      </div>

      {isValid === false && (
        <p className="text-[11px] font-medium text-rose-500">
          {kind === 'national_id' && 'کد ملی ۱۰ رقمی معتبر نیست'}
          {kind === 'mobile' && 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود'}
          {kind === 'sheba' && 'شماره شبا ۲۴ رقمی معتبر نیست'}
          {kind === 'card' && 'شماره کارت باید ۱۶ رقم باشد'}
        </p>
      )}
    </div>
  )
}
