import React from 'react'
import { Check, Lock } from 'lucide-react'
import { cn } from '../../lib/utils'
import { toPersianDigits } from '../../lib/numerals'

export interface StepperStep {
  key?: string
  label: string
  short?: string
  state: 'done' | 'current' | 'pending' | 'locked' | 'skipped'
  sub?: string
}

interface StepperProps {
  steps: StepperStep[]
  onStepClick?: (index: number) => void
  className?: string
}

export const Stepper: React.FC<StepperProps> = ({ steps, onStepClick, className }) => {
  return (
    <nav aria-label="مراحل انجام کار" className={cn('w-full py-2', className)}>
      <ol className="flex items-start justify-between gap-1 overflow-x-auto px-1 pb-1">
        {steps.map((step, index) => {
          const isDone = step.state === 'done'
          const isCurrent = step.state === 'current'
          const isLocked = step.state === 'locked'
          const isSkipped = step.state === 'skipped'
          const clickable = Boolean(onStepClick) && !isLocked
          const content = (
            <>
              <span
                className={cn(
                  'grid h-9 w-9 place-items-center rounded-full text-xs font-black tabular-nums transition-all',
                  isDone && 'bg-emerald-600 text-white',
                  isCurrent && 'border-2 border-[#8C7BFF] bg-white text-[#6D5CE7] ring-4 ring-[#8C7BFF]/15 dark:bg-[#1E2022] dark:text-[#C4BAFF]',
                  isLocked && 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400',
                  isSkipped && 'bg-slate-100 text-slate-500 dark:bg-[#26282B] dark:text-slate-400',
                  step.state === 'pending' &&
                    'border border-slate-300 bg-white text-slate-400 dark:border-white/[0.12] dark:bg-transparent dark:text-slate-500'
                )}
              >
                {isDone ? (
                  <Check className="h-4 w-4" />
                ) : isLocked ? (
                  <Lock className="h-4 w-4" />
                ) : isSkipped ? (
                  <span className="text-[9px]">رد شد</span>
                ) : (
                  toPersianDigits(index + 1)
                )}
              </span>
              <span
                className={cn(
                  'mt-2 max-w-[110px] text-center text-[11px] leading-tight',
                  isDone && 'font-bold text-slate-700 dark:text-slate-200',
                  isCurrent && 'font-black text-slate-900 dark:text-slate-100',
                  isLocked && 'font-bold text-amber-700 dark:text-amber-400',
                  step.state === 'pending' && 'font-medium text-slate-400 dark:text-slate-500',
                  isSkipped && 'font-medium text-slate-400'
                )}
                title={step.label}
              >
                <span className="hidden sm:inline">{step.label}</span>
                <span className="sm:hidden">{step.short || step.label}</span>
                {step.sub && (
                  <span className="mt-0.5 block text-[10px] font-medium text-slate-400">{step.sub}</span>
                )}
              </span>
            </>
          )

          return (
            <li
              key={step.key || step.label}
              className={cn('flex items-start', index < steps.length - 1 && 'flex-1')}
              aria-current={isCurrent ? 'step' : undefined}
            >
              {clickable ? (
                <button
                  type="button"
                  onClick={() => onStepClick?.(index)}
                  className="flex shrink-0 cursor-pointer flex-col items-center rounded-xl outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8C7BFF]/50"
                >
                  {content}
                </button>
              ) : (
                <div className="flex shrink-0 flex-col items-center">{content}</div>
              )}
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'mx-1.5 mt-[18px] h-0.5 min-w-[16px] flex-1 rounded-full transition-colors duration-200 sm:mx-2',
                    isDone ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-[#303338]'
                  )}
                />
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
