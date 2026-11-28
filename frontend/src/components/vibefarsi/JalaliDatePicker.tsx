import React, { useState, useMemo } from 'react'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react'
import { toPersianDigits } from '../../lib/numerals'
import { cn } from '../../lib/utils'

interface JalaliDatePickerProps {
  label?: string
  value: string // ISO YYYY-MM-DD
  onChange: (isoDate: string) => void
  className?: string
  placeholder?: string
}

const WEEKDAYS_FA = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']

const jalaliFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
})

const jalaliMonthFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  year: 'numeric',
  month: 'long',
})

const jalaliDayNumFormatter = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  day: 'numeric',
})

function toIso(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * VibeFarsi-style native RTL Persian Jalali DatePicker (Saturday-first, Friday holiday highlight).
 * Zero external calendar dependencies — powered by native Intl Persian calendar.
 */
export const JalaliDatePicker: React.FC<JalaliDatePickerProps> = ({
  label,
  value,
  onChange,
  className,
  placeholder = 'انتخاب تاریخ شمسی...',
}) => {
  const [open, setOpen] = useState(false)
  const [anchorDate, setAnchorDate] = useState<Date>(() =>
    value ? new Date(`${value}T12:00:00`) : new Date()
  )

  const displayValue = useMemo(() => {
    if (!value) return ''
    const parsed = new Date(`${value}T12:00:00`)
    return Number.isNaN(parsed.getTime()) ? value : jalaliFormatter.format(parsed)
  }, [value])

  // Build current Jalali month days around anchorDate
  const calendarDays = useMemo(() => {
    const targetMonthLabel = jalaliMonthFormatter.format(anchorDate)
    const start = new Date(anchorDate)
    start.setHours(12, 0, 0, 0)

    // Walk back to first day of this Persian month
    while (jalaliMonthFormatter.format(new Date(start.getTime() - 86400000)) === targetMonthLabel) {
      start.setDate(start.getDate() - 1)
    }

    // Saturday = 0 in Iranian week (JS getDay(): Sat=6, Sun=0..Fri=5)
    const firstWeekdayOffset = (start.getDay() + 1) % 7
    const cells: Array<Date | null> = Array.from({ length: firstWeekdayOffset }, () => null)

    const cursor = new Date(start)
    while (jalaliMonthFormatter.format(cursor) === targetMonthLabel) {
      cells.push(new Date(cursor))
      cursor.setDate(cursor.getDate() + 1)
    }

    return { title: targetMonthLabel, cells }
  }, [anchorDate])

  const shiftMonth = (deltaDays: number) => {
    const next = new Date(anchorDate)
    next.setDate(next.getDate() + deltaDays)
    setAnchorDate(next)
  }

  return (
    <div className={cn('relative', className)} dir="rtl">
      {label && (
        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
          {label}
        </label>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full min-h-[44px] items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-right text-sm text-slate-900 transition-colors hover:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
      >
        <span className={displayValue ? '' : 'text-slate-400'}>
          {displayValue || placeholder}
        </span>
        <CalendarIcon className="h-4 w-4 text-emerald-600 shrink-0" />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-30)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="ماه قبل"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              {calendarDays.title}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(30)}
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="ماه بعد"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-400">
            {WEEKDAYS_FA.map((w, i) => (
              <span key={w} className={i === 6 ? 'text-rose-500' : ''}>
                {w}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.cells.map((cell, idx) => {
              if (!cell) return <span key={`empty-${idx}`} />
              const iso = toIso(cell)
              const isSelected = value === iso
              const isFriday = cell.getDay() === 5
              const isToday = iso === toIso(new Date())

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    onChange(iso)
                    setOpen(false)
                  }}
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-lg text-xs font-medium transition-colors',
                    isSelected
                      ? 'bg-emerald-600 text-white font-bold shadow-xs'
                      : isToday
                      ? 'border border-emerald-500 text-emerald-700 dark:text-emerald-400'
                      : isFriday
                      ? 'text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                  )}
                >
                  {jalaliDayNumFormatter.format(cell)}
                </button>
              )
            })}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                const today = new Date()
                setAnchorDate(today)
                onChange(toIso(today))
                setOpen(false)
              }}
              className="text-[11px] font-semibold text-emerald-600 hover:underline"
            >
              امروز ({toPersianDigits(jalaliFormatter.format(new Date()))})
            </button>
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange('')
                  setOpen(false)
                }}
                className="text-[11px] text-slate-400 hover:text-rose-500"
              >
                پاک کردن
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
