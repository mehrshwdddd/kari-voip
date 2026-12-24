import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Lock } from 'lucide-react'
import { toPersianDigits } from '../../lib/numerals'
import { cn } from '../../lib/utils'

interface HoldCountdownProps {
  expiresAt?: string | null
  onExpire?: () => void
  className?: string
  compact?: boolean
}

function remainingSeconds(expiresAt: string): number {
  const target = Date.parse(expiresAt)
  if (Number.isNaN(target)) return 0
  return Math.max(0, Math.floor((target - Date.now()) / 1000))
}

export const HoldCountdown: React.FC<HoldCountdownProps> = ({ expiresAt, onExpire, className, compact = false }) => {
  const [seconds, setSeconds] = useState(() => (expiresAt ? remainingSeconds(expiresAt) : 0))
  const expiredRef = useRef(false)

  useEffect(() => {
    expiredRef.current = false
    if (!expiresAt) {
      setSeconds(0)
      return
    }
    setSeconds(remainingSeconds(expiresAt))
    const timer = window.setInterval(() => {
      const next = remainingSeconds(expiresAt)
      setSeconds(next)
      if (next <= 0 && !expiredRef.current) {
        expiredRef.current = true
        onExpire?.()
      }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [expiresAt, onExpire])

  const label = useMemo(() => {
    const minutes = Math.floor(seconds / 60)
    const rest = seconds % 60
    return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
  }, [seconds])

  if (!expiresAt) return null

  return (
    <span
      data-testid="hold-countdown"
      className={cn(
        'inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black tabular-nums text-amber-700 dark:bg-amber-950/40 dark:text-amber-300',
        className
      )}
    >
      <Lock className="h-3 w-3" />
      {compact ? toPersianDigits(label) : `قفل موقت: ${toPersianDigits(label)}`}
    </span>
  )
}
