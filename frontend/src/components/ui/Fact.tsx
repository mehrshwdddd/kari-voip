import React, { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { cn } from '../../lib/utils'

interface FactProps {
  label: string
  children: React.ReactNode
  ltr?: boolean
  copyValue?: string
  stacked?: boolean
  className?: string
}

export const Fact: React.FC<FactProps> = ({ label, children, ltr = false, copyValue, stacked = false, className }) => {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    if (!copyValue) return
    try {
      await navigator.clipboard.writeText(copyValue)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard can be blocked in insecure contexts; keep the UI quiet.
    }
  }

  return (
    <div
      className={cn(
        stacked
          ? 'min-w-0 rounded-2xl bg-slate-50 px-3.5 py-3 dark:bg-[#26282B]'
          : 'flex items-center justify-between gap-4 py-2.5 text-xs',
        className
      )}
    >
      <dt className={cn('text-slate-500 dark:text-slate-400', stacked ? 'text-[11px]' : 'text-xs')}>{label}</dt>
      <dd
        className={cn(
          'flex min-w-0 items-center gap-2 text-[13px] font-bold text-slate-900 dark:text-slate-100',
          stacked && 'mt-2'
        )}
      >
        <span className="truncate" dir={ltr ? 'ltr' : undefined}>
          {children}
        </span>
        {copyValue && (
          <button
            type="button"
            onClick={copy}
            aria-label={`کپی ${label}`}
            title={copied ? 'کپی شد' : `کپی ${label}`}
            className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#303338] dark:hover:text-slate-200"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        )}
      </dd>
    </div>
  )
}
