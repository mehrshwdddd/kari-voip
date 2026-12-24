import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import { toPersianDigits } from '../../lib/numerals'
import {
  JALALI_MONTHS,
  getOccasionsForDate,
  gregorianToJalali,
  jalaliMonthLength,
  jalaliToGregorian,
} from '../../lib/jalaliHolidays'
import { cn } from '../../lib/utils'
import { Select } from '../ui/Select'

interface JalaliDatePickerProps {
  label?: string
  value: string // ISO YYYY-MM-DD
  onChange: (isoDate: string) => void
  className?: string
  placeholder?: string
}

const WEEKDAYS_FA = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']

function toIso(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * VibeFarsi Enterprise Jalali DatePicker:
 * - Portaled popup (never clipped inside Modals / overflow-hidden cards)
 * - Direct Jalali Year & Month selectors (1399..1410)
 * - Highlights Official Iranian Solar & Lunar Holidays
 */
export const JalaliDatePicker: React.FC<JalaliDatePickerProps> = ({
  label,
  value,
  onChange,
  className,
  placeholder = 'انتخاب تاریخ شمسی...',
}) => {
  const today = useMemo(() => new Date(), [])
  const [todayJy, todayJm, todayJd] = useMemo(
    () => gregorianToJalali(today.getFullYear(), today.getMonth() + 1, today.getDate()),
    [today]
  )

  const initialDate = useMemo(() => {
    if (!value) return [todayJy, todayJm] as [number, number]
    const parsed = new Date(`${value}T12:00:00`)
    if (Number.isNaN(parsed.getTime())) return [todayJy, todayJm] as [number, number]
    const [jy, jm] = gregorianToJalali(parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate())
    return [jy, jm] as [number, number]
  }, [value, todayJy, todayJm])

  const [open, setOpen] = useState(false)
  const [viewYear, setViewYear] = useState<number>(initialDate[0])
  const [viewMonth, setViewMonth] = useState<number>(initialDate[1])
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)
  const [coords, setCoords] = useState({ top: 0, left: 0 })

  useEffect(() => {
    if (!open) return
    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect()
      if (!rect) return
      const popupW = 304
      const left = Math.max(12, Math.min(rect.right - popupW, window.innerWidth - popupW - 12))
      const spaceBelow = window.innerHeight - rect.bottom
      const top = spaceBelow > 340 ? rect.bottom + 8 : Math.max(12, rect.top - 340)
      setCoords({ top, left })
    }
    updatePosition()
    const onDocClick = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    document.addEventListener('mousedown', onDocClick)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
      document.removeEventListener('mousedown', onDocClick)
    }
  }, [open])

  const displayValue = useMemo(() => {
    if (!value) return ''
    const parsed = new Date(`${value}T12:00:00`)
    if (Number.isNaN(parsed.getTime())) return value
    const [jy, jm, jd] = gregorianToJalali(parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate())
    return `${toPersianDigits(jd)} ${JALALI_MONTHS[jm - 1]} ${toPersianDigits(jy)}`
  }, [value])

  const yearOptions = useMemo(() => {
    const arr: number[] = []
    for (let y = todayJy - 5; y <= todayJy + 5; y++) arr.push(y)
    return arr
  }, [todayJy])

  const cells = useMemo(() => {
    const first = jalaliToGregorian(viewYear, viewMonth, 1)
    const offset = (first.getDay() + 1) % 7
    const count = jalaliMonthLength(viewYear, viewMonth)
    const result: Array<{ date: Date; iso: string; jd: number; isHoliday: boolean; occasionTitle?: string } | null> =
      Array.from({ length: offset }, () => null)

    for (let d = 1; d <= count; d++) {
      const date = jalaliToGregorian(viewYear, viewMonth, d)
      const occasions = getOccasionsForDate(date, viewMonth, d)
      const isHoliday = date.getDay() === 5 || occasions.some((o) => o.isHoliday)
      result.push({
        date,
        iso: toIso(date),
        jd: d,
        isHoliday,
        occasionTitle: occasions.map((o) => o.title).join(' • '),
      })
    }
    return result
  }, [viewYear, viewMonth])

  const shiftMonth = (delta: number) => {
    let m = viewMonth + delta
    let y = viewYear
    if (m < 1) {
      m = 12
      y -= 1
    } else if (m > 12) {
      m = 1
      y += 1
    }
    setViewMonth(m)
    setViewYear(y)
  }

  return (
    <div className={cn('relative', className)} dir="rtl">
      {label && (
        <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
          {label}
        </label>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full min-h-[42px] items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-right text-xs font-bold text-slate-900 transition-colors hover:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 cursor-pointer"
      >
        <span className={displayValue ? '' : 'text-slate-400 font-normal'}>
          {displayValue || placeholder}
        </span>
        <CalendarDaysIcon className="h-4 w-4 text-blue-600 shrink-0" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            dir="rtl"
            style={{ position: 'fixed', top: coords.top, left: coords.left, zIndex: 95 }}
            className="w-[304px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="ماه قبل"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-1">
                <Select
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-extrabold text-slate-900 dark:text-white outline-none cursor-pointer"
                >
                  {JALALI_MONTHS.map((m, idx) => (
                    <option key={m} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </Select>
                <Select
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-xs font-extrabold text-slate-900 dark:text-white outline-none cursor-pointer"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {toPersianDigits(y)}
                    </option>
                  ))}
                </Select>
              </div>

              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="ماه بعد"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-extrabold text-slate-400">
              {WEEKDAYS_FA.map((w, i) => (
                <span key={w} className={i === 6 ? 'text-rose-500' : ''}>
                  {w}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {cells.map((cell, idx) => {
                if (!cell) return <span key={`empty-${idx}`} />
                const isSelected = value === cell.iso
                const isToday = cell.iso === toIso(today)
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    title={cell.occasionTitle || undefined}
                    onClick={() => {
                      onChange(cell.iso)
                      setOpen(false)
                    }}
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold transition-all cursor-pointer',
                      isSelected
                        ? 'bg-blue-600 text-white shadow-xs'
                        : isToday
                          ? 'ring-2 ring-blue-500/50 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                          : cell.isHoliday
                            ? 'text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                    )}
                  >
                    {toPersianDigits(cell.jd)}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setViewYear(todayJy)
                  setViewMonth(todayJm)
                  onChange(toIso(today))
                  setOpen(false)
                }}
                className="font-bold text-blue-600 hover:underline cursor-pointer"
              >
                امروز ({toPersianDigits(todayJd)} {JALALI_MONTHS[todayJm - 1]})
              </button>
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange('')
                    setOpen(false)
                  }}
                  className="inline-flex items-center gap-0.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                >
                  <XMarkIcon className="h-3.5 w-3.5" />
                  پاک کردن
                </button>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
