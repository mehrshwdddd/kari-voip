import React from 'react'
import { InputOTP, REGEXP_ONLY_DIGITS } from '@heroui/react'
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
 * HeroUI v3 InputOTP + VibeFarsi Persian/Arabic digit normalization (explicit LTR slot container).
 */
export const PersianOtpInput: React.FC<PersianOtpInputProps> = ({
  value,
  onChange,
  length = 6,
  className,
}) => {
  return (
    <div dir="ltr" className={cn('flex justify-center', className)}>
      <InputOTP
        maxLength={length}
        pattern={REGEXP_ONLY_DIGITS}
        value={normalizeDigits(value)}
        onChange={(val) => onChange(normalizeDigits(val))}
        pasteTransformer={(pasted) => normalizeDigits(pasted)}
      >
        <InputOTP.Group>
          {Array.from({ length }).map((_, idx) => (
            <InputOTP.Slot key={idx} index={idx} />
          ))}
        </InputOTP.Group>
      </InputOTP>
    </div>
  )
}
