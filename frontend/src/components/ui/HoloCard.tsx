import React, { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { cn } from '../../lib/utils'

interface HoloCardProps {
  bank: string
  owner: string
  card: string
  account?: string
  iban?: string
  className?: string
}

/**
 * Bank / loyalty card with a subtle pointer-driven tilt and shine.
 * Respects prefers-reduced-motion.
 */
export const HoloCard: React.FC<HoloCardProps> = ({ bank, owner, card, account, iban, className }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 50 })
  const [copied, setCopied] = useState<string | null>(null)

  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    setTilt({ rx: (0.5 - y) * 10, ry: (x - 0.5) * 14, mx: x * 100, my: y * 100 })
  }

  const reset = () => setTilt({ rx: 0, ry: 0, mx: 50, my: 50 })

  const copy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(key)
      window.setTimeout(() => setCopied(null), 1500)
    } catch {
      // ignore
    }
  }

  return (
    <div className={cn('mx-auto w-full max-w-sm', className)}>
      <div style={{ perspective: '900px' }} onPointerMove={move} onPointerLeave={reset}>
        <div
          className="relative w-full overflow-hidden rounded-[22px] bg-[#0b0b0c] p-5 text-white shadow-xl ring-1 ring-white/10 transition-transform duration-200 ease-out"
          style={{ transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)` }}
        >
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
            style={{
              background: `radial-gradient(circle at ${tilt.mx}% ${tilt.my}%, rgb(255 255 255 / .14), transparent 50%)`,
            }}
          />
          <div className="relative flex flex-col justify-between gap-10">
            <div className="flex items-start justify-between gap-3">
              <span className="text-sm font-bold">{bank}</span>
              <span
                className="h-7 w-9 rounded-md bg-[linear-gradient(135deg,#e8d9a8,#b99b55)] opacity-90"
                aria-hidden="true"
              />
            </div>
            <div className="flex items-center justify-between gap-2" dir="ltr">
              <span className="text-lg font-medium tracking-[.14em] tabular-nums">
                {card.replace(/(.{4})/g, '$1 ').trim()}
              </span>
              <button
                type="button"
                aria-label="کپی شماره کارت"
                onClick={() => copy(card, 'card')}
                className="grid h-7 w-7 place-items-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20"
              >
                {copied === 'card' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
            <div className="flex items-end justify-between gap-3">
              <span className="min-w-0 truncate text-sm font-medium text-white/90">{owner || bank}</span>
              <span className="text-xs tracking-widest text-white/50" dir="ltr" aria-hidden="true">
                DEBIT
              </span>
            </div>
          </div>
        </div>
      </div>
      {(account || iban) && (
        <dl className="mt-3 divide-y divide-slate-100 rounded-2xl bg-slate-50 px-4 dark:divide-white/[0.06] dark:bg-[#26282B]">
          {account && (
            <div className="flex items-center justify-between gap-4 py-2.5 text-xs">
              <dt className="text-slate-500 dark:text-slate-400">شماره حساب</dt>
              <dd className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100" dir="ltr">
                {account}
                <button
                  type="button"
                  aria-label="کپی شماره حساب"
                  onClick={() => copy(account, 'account')}
                  className="grid h-6 w-6 place-items-center rounded-full text-slate-400 hover:bg-slate-100"
                >
                  {copied === 'account' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </dd>
            </div>
          )}
          {iban && (
            <div className="flex items-center justify-between gap-4 py-2.5 text-xs">
              <dt className="text-slate-500 dark:text-slate-400">شماره شبا</dt>
              <dd className="flex items-center gap-2 font-bold text-slate-900 dark:text-slate-100" dir="ltr">
                IR{iban}
                <button
                  type="button"
                  aria-label="کپی شماره شبا"
                  onClick={() => copy(`IR${iban}`, 'iban')}
                  className="grid h-6 w-6 place-items-center rounded-full text-slate-400 hover:bg-slate-100"
                >
                  {copied === 'iban' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </dd>
            </div>
          )}
        </dl>
      )}
    </div>
  )
}
