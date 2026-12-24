import React, { useEffect, useRef, useState } from 'react'
import { Check, Loader2, X } from 'lucide-react'
import { cn } from '../../lib/utils'
import { notify } from '../../lib/notify'

type Phase = 'idle' | 'confirm' | 'pending' | 'done'

interface ActionButtonProps {
  onConfirm: () => Promise<unknown> | unknown
  children: React.ReactNode
  confirmLabel?: string
  cancelLabel?: string
  pendingLabel?: string
  doneLabel?: string
  tone?: 'primary' | 'danger' | 'success'
  size?: 'sm' | 'md'
  className?: string
  confirmMessage?: string
  successMessage?: string
  icon?: React.ReactNode
  disabled?: boolean
  testId?: string
}

/**
 * Inline action button that morphs between idle -> confirm -> pending -> done
 * instead of opening a separate confirmation modal.
 */
export const ActionButton: React.FC<ActionButtonProps> = ({
  onConfirm,
  children,
  confirmLabel = 'تایید',
  cancelLabel = 'انصراف',
  pendingLabel = 'در حال انجام...',
  doneLabel = 'انجام شد',
  tone = 'primary',
  size = 'sm',
  className,
  confirmMessage,
  successMessage,
  icon,
  disabled = false,
  testId,
}) => {
  const [phase, setPhase] = useState<Phase>('idle')
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  const toneClasses = {
    primary: 'border-[#8C7BFF]/40 bg-[#8C7BFF]/10 text-[#6D5CE7] dark:text-[#C4BAFF]',
    danger: 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300',
    success:
      'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300',
  }[tone]

  const sizeClasses = size === 'sm' ? 'min-h-[36px] px-3.5 text-xs' : 'min-h-[42px] px-5 text-sm'

  const confirm = async () => {
    setPhase('pending')
    try {
      await onConfirm()
      setPhase('done')
      if (successMessage) notify.success(successMessage)
      timerRef.current = window.setTimeout(() => setPhase('idle'), 2200)
    } catch (error) {
      setPhase('idle')
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'انجام عملیات با خطا مواجه شد.'
      notify.error(message)
    }
  }

  if (phase === 'confirm') {
    return (
      <div
        className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-slate-200 bg-white p-1 dark:border-white/[0.1] dark:bg-[#1E2022]"
        data-testid={testId}
        data-phase="confirm"
      >
        {confirmMessage && (
          <span className="px-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">{confirmMessage}</span>
        )}
        <button
          type="button"
          onClick={confirm}
          className={cn(
            'inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 text-xs font-bold transition-colors',
            tone === 'danger'
              ? 'bg-rose-600 text-white hover:bg-rose-700'
              : 'bg-emerald-600 text-white hover:bg-emerald-700'
          )}
        >
          <Check className="h-3.5 w-3.5" />
          {confirmLabel}
        </button>
        <button
          type="button"
          onClick={() => setPhase('idle')}
          className="inline-flex min-h-[32px] items-center gap-1 rounded-full px-3 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#26282B]"
        >
          <X className="h-3.5 w-3.5" />
          {cancelLabel}
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      disabled={disabled || phase === 'pending'}
      onClick={() => setPhase('confirm')}
      data-testid={testId}
      data-phase={phase}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-full border font-bold transition-all focus:outline-none focus:ring-2 focus:ring-[#8C7BFF]/40 disabled:cursor-not-allowed disabled:opacity-50',
        sizeClasses,
        phase === 'done'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'
          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/[0.1] dark:bg-[#1E2022] dark:text-slate-200 dark:hover:bg-[#26282B]',
        className
      )}
    >
      {phase === 'pending' ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : phase === 'done' ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        icon
      )}
      <span>{phase === 'pending' ? pendingLabel : phase === 'done' ? doneLabel : children}</span>
    </button>
  )
}
