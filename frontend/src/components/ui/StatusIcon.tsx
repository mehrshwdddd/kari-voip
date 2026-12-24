import React from 'react'
import {
  AlertTriangle,
  Ban,
  Boxes,
  CheckCheck,
  CheckCircle2,
  CircleHelp,
  Clock,
  CreditCard,
  RotateCcw,
  Truck,
  XCircle,
} from 'lucide-react'
import { cn } from '../../lib/utils'

export type StatusTone =
  | 'success'
  | 'pending'
  | 'payment'
  | 'warning'
  | 'danger'
  | 'canceled'
  | 'done'
  | 'refund'
  | 'shipped'
  | 'processing'
  | 'neutral'

const toneConfig: Record<StatusTone, { icon: React.ComponentType<{ className?: string }>; text: string; bg: string }> = {
  success: { icon: CheckCircle2, text: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/40' },
  pending: { icon: Clock, text: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/40' },
  payment: { icon: CreditCard, text: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/40' },
  warning: { icon: AlertTriangle, text: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-orange-950/40' },
  danger: { icon: XCircle, text: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/40' },
  canceled: { icon: Ban, text: 'text-red-500 dark:text-red-400', bg: 'bg-red-50 dark:bg-red-950/40' },
  done: { icon: CheckCheck, text: 'text-slate-600 dark:text-slate-300', bg: 'bg-slate-100 dark:bg-[#26282B]' },
  refund: { icon: RotateCcw, text: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-950/40' },
  shipped: { icon: Truck, text: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-950/40' },
  processing: { icon: Boxes, text: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-950/40' },
  neutral: { icon: CircleHelp, text: 'text-slate-500 dark:text-slate-400', bg: 'bg-slate-100 dark:bg-[#26282B]' },
}

interface StatusIconProps {
  tone?: StatusTone
  label?: string
  size?: 'xs' | 'sm' | 'icon' | 'tile' | 'badge'
  className?: string
}

/**
 * One icon + one tone for each meaning, so users learn each status once.
 */
export const StatusIcon: React.FC<StatusIconProps> = ({ tone = 'neutral', label, size = 'sm', className }) => {
  const config = toneConfig[tone] ?? toneConfig.neutral
  const Icon = config.icon

  if (size === 'icon') {
    return (
      <span
        title={label}
        className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full', config.bg, config.text, className)}
      >
        <Icon className="h-3.5 w-3.5" />
        {label && <span className="sr-only">{label}</span>}
      </span>
    )
  }

  if (size === 'tile') {
    return (
      <span
        title={label}
        className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-2xl', config.bg, config.text, className)}
      >
        <Icon className="h-6 w-6" />
        {label && <span className="sr-only">{label}</span>}
      </span>
    )
  }

  if (size === 'badge') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold',
          config.bg,
          config.text,
          className
        )}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        {label}
      </span>
    )
  }

  return <Icon className={cn(size === 'xs' ? 'h-3.5 w-3.5' : 'h-4 w-4', config.text, className)} />
}

export function appointmentStatusMeta(status?: string | null): { tone: StatusTone; label: string } {
  switch ((status || '').toLowerCase()) {
    case 'confirmed':
      return { tone: 'success', label: 'تأیید شده' }
    case 'completed':
      return { tone: 'done', label: 'تکمیل شده' }
    case 'cancelled':
    case 'canceled':
      return { tone: 'canceled', label: 'لغو شده' }
    case 'no_show':
      return { tone: 'danger', label: 'عدم حضور' }
    case 'rescheduled':
      return { tone: 'processing', label: 'جابجا شده' }
    case 'pending':
      return { tone: 'pending', label: 'در انتظار تایید' }
    default:
      return { tone: 'neutral', label: status || 'نامشخص' }
  }
}

export function waitlistStatusMeta(status?: string | null): { tone: StatusTone; label: string } {
  switch ((status || '').toLowerCase()) {
    case 'notified':
      return { tone: 'payment', label: 'اطلاع‌رسانی شد' }
    case 'booked':
    case 'converted':
      return { tone: 'success', label: 'تبدیل به نوبت' }
    case 'cancelled':
      return { tone: 'canceled', label: 'لغو شده' }
    case 'in_progress':
      return { tone: 'processing', label: 'در حال پیگیری' }
    case 'waiting':
      return { tone: 'pending', label: 'در انتظار' }
    default:
      return { tone: 'neutral', label: status || 'نامشخص' }
  }
}
