import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, Chip } from '@heroui/react'
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  PlusIcon,
} from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { toPersianDigits } from '../../../lib/numerals'
import { cn } from '../../../lib/utils'

interface CalendarAppointment {
  id: number
  starts_at: string
  status: string
  contact?: { first_name: string; last_name?: string; phone_primary?: string }
  service?: { name: string }
}

const WEEKDAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']

const faDayFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric' })
const faMonthYearFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  month: 'long',
  year: 'numeric',
})
const faFullDateFmt = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

function isoDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * Interactive Executive Jalali (Shamsi) Calendar for Dashboard:
 * - Native `fa-IR-u-ca-persian` month/day rendering (100% accurate Iranian leap years, zero CDN)
 * - Highlights Today, Fridays, and days with scheduled appointments
 * - Live daily agenda panel + quick jump to Appointments booking
 */
export const ExecutiveJalaliCalendar: React.FC = () => {
  const navigate = useNavigate()
  const today = useMemo(() => new Date(), [])
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date())
  const [selectedKey, setSelectedKey] = useState<string>(() => isoDateKey(new Date()))

  const { data: appointments = [] } = useQuery<CalendarAppointment[]>({
    queryKey: ['dashboard-calendar-appointments'],
    queryFn: async () => {
      try {
        const res = await apiClient.get('/appointments?per_page=100')
        return res.data?.data ?? res.data?.appointments ?? []
      } catch {
        return []
      }
    },
  })

  const appointmentsByDate = useMemo(() => {
    const map: Record<string, CalendarAppointment[]> = {}
    for (const apt of appointments) {
      if (!apt.starts_at) continue
      const key = isoDateKey(new Date(apt.starts_at))
      if (!map[key]) map[key] = []
      map[key].push(apt)
    }
    return map
  }, [appointments])

  // Build 35-day Persian month grid around anchorDate
  const calendarDays = useMemo(() => {
    const currentMonthLabel = faMonthYearFmt.format(anchorDate)
    // Walk backward to find the 1st of this Jalali month
    const cursor = new Date(anchorDate)
    cursor.setHours(12, 0, 0, 0)
    for (let i = 0; i < 32; i++) {
      const prev = new Date(cursor)
      prev.setDate(prev.getDate() - 1)
      if (faMonthYearFmt.format(prev) !== currentMonthLabel) break
      cursor.setTime(prev.getTime())
    }

    // Saturday = 0 in Iranian week (JS getDay(): Sat=6, Sun=0..Fri=5)
    const startOffset = (cursor.getDay() + 1) % 7
    const gridStart = new Date(cursor)
    gridStart.setDate(gridStart.getDate() - startOffset)

    const cells: Array<{
      date: Date
      key: string
      inMonth: boolean
      isToday: boolean
      isFriday: boolean
      dayLabel: string
    }> = []

    const todayKey = isoDateKey(today)

    for (let i = 0; i < 35; i++) {
      const d = new Date(gridStart)
      d.setDate(gridStart.getDate() + i)
      const key = isoDateKey(d)
      cells.push({
        date: d,
        key,
        inMonth: faMonthYearFmt.format(d) === currentMonthLabel,
        isToday: key === todayKey,
        isFriday: d.getDay() === 5,
        dayLabel: faDayFmt.format(d),
      })
    }

    return { monthLabel: currentMonthLabel, cells }
  }, [anchorDate, today])

  const shiftMonth = (deltaDays: number) => {
    const next = new Date(anchorDate)
    next.setDate(next.getDate() + deltaDays)
    setAnchorDate(next)
  }

  const selectedDateObj = useMemo(() => {
    const found = calendarDays.cells.find((c) => c.key === selectedKey)
    return found?.date ?? today
  }, [calendarDays.cells, selectedKey, today])

  const selectedAppointments = appointmentsByDate[selectedKey] ?? []

  return (
    <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
      <Card.Content className="p-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Calendar Grid */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <CalendarDaysIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-900 dark:text-white">
                    تقویم اجرایی شمسی
                  </h2>
                  <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400">
                    {calendarDays.monthLabel}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  onPress={() => {
                    const now = new Date()
                    setAnchorDate(now)
                    setSelectedKey(isoDateKey(now))
                  }}
                >
                  امروز
                </Button>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="ماه قبل"
                  onPress={() => shiftMonth(-30)}
                >
                  <ChevronRightIcon className="h-4 w-4" />
                </Button>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="ماه بعد"
                  onPress={() => shiftMonth(30)}
                >
                  <ChevronLeftIcon className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAYS.map((day, idx) => (
                <div
                  key={day}
                  className={cn(
                    'py-1.5 text-[11px] font-extrabold',
                    idx === 6 ? 'text-rose-500' : 'text-slate-400'
                  )}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Day Cells */}
            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.cells.map((cell) => {
                const count = appointmentsByDate[cell.key]?.length ?? 0
                const isSelected = cell.key === selectedKey
                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedKey(cell.key)}
                    className={cn(
                      'relative flex flex-col items-center justify-center rounded-xl py-2 text-xs font-bold transition-all cursor-pointer min-h-[44px]',
                      !cell.inMonth && 'opacity-35',
                      isSelected
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                        : cell.isToday
                        ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500/40'
                        : cell.isFriday
                        ? 'text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    )}
                  >
                    <span>{cell.dayLabel}</span>
                    {count > 0 && (
                      <span
                        className={cn(
                          'mt-0.5 h-1.5 w-1.5 rounded-full',
                          isSelected ? 'bg-white' : 'bg-emerald-500'
                        )}
                      />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Selected Day Agenda */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-700/70 pb-3">
                <div>
                  <div className="text-xs font-black text-slate-900 dark:text-white">
                    {faFullDateFmt.format(selectedDateObj)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {toPersianDigits(selectedAppointments.length)} نوبت برنامه‌ریزی‌شده
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  onPress={() => navigate('/appointments')}
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  نوبت جدید
                </Button>
              </div>

              {selectedAppointments.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  برای این روز نوبتی ثبت نشده است.
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {selectedAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      onClick={() => navigate('/appointments')}
                      className="flex items-center justify-between rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-3 cursor-pointer hover:border-blue-500/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {apt.contact
                            ? `${apt.contact.first_name} ${apt.contact.last_name || ''}`
                            : 'مشتری'}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5">
                          <ClockIcon className="h-3.5 w-3.5" />
                          <span>
                            {new Date(apt.starts_at).toLocaleTimeString('fa-IR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {apt.service?.name && <span>• {apt.service.name}</span>}
                        </div>
                      </div>
                      <Chip size="sm" variant="soft" color="accent">
                        {apt.status}
                      </Chip>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="text-[11px] text-slate-400 flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
              <span>تقویم رسمی هجری شمسی</span>
              <button
                type="button"
                onClick={() => navigate('/appointments')}
                className="font-bold text-blue-600 hover:underline cursor-pointer"
              >
                مشاهده همه نوبت‌ها
              </button>
            </div>
          </div>
        </div>
      </Card.Content>
    </Card>
  )
}
