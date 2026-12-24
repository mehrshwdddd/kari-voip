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
  SparklesIcon,
} from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { toPersianDigits } from '../../../lib/numerals'
import {
  JALALI_MONTHS,
  getOccasionsForDate,
  gregorianToJalali,
  jalaliMonthLength,
  jalaliToGregorian,
  type CalendarOccasion,
} from '../../../lib/jalaliHolidays'
import { cn } from '../../../lib/utils'
import { Select } from '../../../components/ui/Select'

interface CalendarAppointment {
  id: number
  starts_at: string
  status: string
  contact?: { first_name: string; last_name?: string }
  service?: { name: string }
}

const WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه']
const WEEKDAYS_SHORT = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']

function isoDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const ExecutiveJalaliCalendar: React.FC = () => {
  const navigate = useNavigate()
  const today = useMemo(() => new Date(), [])
  const [todayJy, todayJm, todayJd] = useMemo(
    () => gregorianToJalali(today.getFullYear(), today.getMonth() + 1, today.getDate()),
    [today]
  )

  const [viewYear, setViewYear] = useState<number>(todayJy)
  const [viewMonth, setViewMonth] = useState<number>(todayJm)
  const [selectedKey, setSelectedKey] = useState<string>(() => isoDateKey(new Date()))

  const yearOptions = useMemo(() => {
    const arr: number[] = []
    for (let y = todayJy - 5; y <= todayJy + 5; y++) arr.push(y)
    return arr
  }, [todayJy])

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

  const monthCells = useMemo(() => {
    const firstDayDate = jalaliToGregorian(viewYear, viewMonth, 1)
    const startOffset = (firstDayDate.getDay() + 1) % 7 // Sat = 0 .. Fri = 6
    const daysInMonth = jalaliMonthLength(viewYear, viewMonth)
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7
    const todayKey = isoDateKey(today)

    const cells: Array<{
      date: Date
      key: string
      jy: number
      jm: number
      jd: number
      inMonth: boolean
      isToday: boolean
      isFriday: boolean
      isHoliday: boolean
      occasions: CalendarOccasion[]
    }> = []

    for (let i = 0; i < totalCells; i++) {
      const d = new Date(firstDayDate)
      d.setDate(firstDayDate.getDate() - startOffset + i)
      const [jy, jm, jd] = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate())
      const occasions = getOccasionsForDate(d, jm, jd)
      const isFriday = d.getDay() === 5
      const isHoliday = isFriday || occasions.some((o) => o.isHoliday)
      cells.push({
        date: d,
        key: isoDateKey(d),
        jy,
        jm,
        jd,
        inMonth: jy === viewYear && jm === viewMonth,
        isToday: isoDateKey(d) === todayKey,
        isFriday,
        isHoliday,
        occasions,
      })
    }

    return cells
  }, [viewYear, viewMonth, today])

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1)
      setViewMonth(12)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1)
      setViewMonth(1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const goToday = () => {
    setViewYear(todayJy)
    setViewMonth(todayJm)
    setSelectedKey(isoDateKey(today))
  }

  const selectedCell = useMemo(() => {
    const found = monthCells.find((c) => c.key === selectedKey)
    if (found) return found
    const fallbackDate = new Date(selectedKey + 'T12:00:00')
    const [jy, jm, jd] = gregorianToJalali(
      fallbackDate.getFullYear(),
      fallbackDate.getMonth() + 1,
      fallbackDate.getDate()
    )
    const occasions = getOccasionsForDate(fallbackDate, jm, jd)
    return {
      date: fallbackDate,
      key: selectedKey,
      jy,
      jm,
      jd,
      inMonth: true,
      isToday: false,
      isFriday: fallbackDate.getDay() === 5,
      isHoliday: fallbackDate.getDay() === 5 || occasions.some((o) => o.isHoliday),
      occasions,
    }
  }, [monthCells, selectedKey])

  const selectedAppointments = appointmentsByDate[selectedKey] ?? []
  const monthHolidays = useMemo(
    () => monthCells.filter((c) => c.inMonth && c.occasions.length > 0),
    [monthCells]
  )

  return (
    <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl">
      <Card.Content className="p-4 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Calendar Grid + Year/Month Switcher */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                  <CalendarDaysIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-900 dark:text-white">
                    تقویم اجرایی شمسی
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    همراه با تعطیلات و مناسبت‌های رسمی ایران
                  </p>
                </div>
              </div>

              {/* Direct Month & Year Selectors + Prev/Next + Today */}
              <div className="flex flex-wrap items-center gap-1.5">
                <Select
                  aria-label="انتخاب ماه شمسی"
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-extrabold text-slate-800 dark:text-white outline-none focus:border-blue-500 cursor-pointer"
                >
                  {JALALI_MONTHS.map((mName, idx) => (
                    <option key={mName} value={idx + 1}>
                      {mName}
                    </option>
                  ))}
                </Select>

                <Select
                  aria-label="انتخاب سال شمسی"
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-extrabold text-slate-800 dark:text-white outline-none focus:border-blue-500 cursor-pointer"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {toPersianDigits(y)}
                    </option>
                  ))}
                </Select>

                <Button size="sm" variant="secondary" onPress={goToday}>
                  امروز ({toPersianDigits(todayJd)} {JALALI_MONTHS[todayJm - 1]})
                </Button>

                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="ماه قبل"
                  onPress={goPrevMonth}
                >
                  <ChevronRightIcon className="h-4 w-4" />
                </Button>
                <Button
                  isIconOnly
                  size="sm"
                  variant="ghost"
                  aria-label="ماه بعد"
                  onPress={goNextMonth}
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
                  <span className="hidden sm:inline">{day}</span>
                  <span className="sm:hidden">{WEEKDAYS_SHORT[idx]}</span>
                </div>
              ))}
            </div>

            {/* Day Matrix */}
            <div className="grid grid-cols-7 gap-1.5">
              {monthCells.map((cell) => {
                const aptCount = appointmentsByDate[cell.key]?.length ?? 0
                const isSelected = cell.key === selectedKey
                const hasOccasion = cell.occasions.length > 0

                return (
                  <button
                    key={cell.key}
                    type="button"
                    title={cell.occasions.map((o) => o.title).join(' • ') || undefined}
                    onClick={() => setSelectedKey(cell.key)}
                    className={cn(
                      'relative flex flex-col items-center justify-center rounded-2xl py-2 text-xs font-bold transition-all cursor-pointer min-h-[46px]',
                      !cell.inMonth && 'opacity-30',
                      isSelected
                        ? cell.isHoliday
                          ? 'bg-rose-600 text-white shadow-sm'
                          : 'bg-blue-600 text-white shadow-sm'
                        : cell.isToday
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/50'
                          : cell.isHoliday
                            ? 'bg-rose-50/70 dark:bg-rose-950/25 text-rose-600 dark:text-rose-400 hover:bg-rose-100/70'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    )}
                  >
                    <span>{toPersianDigits(cell.jd)}</span>
                    <div className="mt-0.5 flex items-center gap-1 h-1.5">
                      {hasOccasion && (
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            isSelected
                              ? 'bg-white'
                              : cell.isHoliday
                                ? 'bg-rose-500'
                                : 'bg-amber-500'
                          )}
                        />
                      )}
                      {aptCount > 0 && (
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            isSelected ? 'bg-emerald-200' : 'bg-emerald-500'
                          )}
                        />
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right Panel: Selected Day Occasions + Appointments + Month Occasions */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-4 space-y-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2 border-b border-slate-200/70 dark:border-slate-700/70 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-slate-900 dark:text-white">
                      {WEEKDAYS[(selectedCell.date.getDay() + 1) % 7]}{' '}
                      {toPersianDigits(selectedCell.jd)} {JALALI_MONTHS[selectedCell.jm - 1]}{' '}
                      {toPersianDigits(selectedCell.jy)}
                    </span>
                    {selectedCell.isHoliday && (
                      <Chip size="sm" variant="soft" color="danger">
                        تعطیل رسمی
                      </Chip>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {toPersianDigits(selectedAppointments.length)} نوبت ثبت‌شده
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="primary"
                  onPress={() => navigate('/appointments')}
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  ثبت نوبت
                </Button>
              </div>

              {/* Official Occasions for Selected Day */}
              {selectedCell.occasions.length > 0 && (
                <div className="space-y-1.5">
                  {selectedCell.occasions.map((occ) => (
                    <div
                      key={occ.title}
                      className={cn(
                        'flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold border',
                        occ.isHoliday
                          ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60'
                          : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-900/60'
                      )}
                    >
                      <SparklesIcon className="h-4 w-4 shrink-0" />
                      <span>{occ.title}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Appointments for Selected Day */}
              {selectedAppointments.length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-400">
                  نوبتی در این تاریخ ثبت نشده است.
                </div>
              ) : (
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {selectedAppointments.map((apt) => (
                    <div
                      key={apt.id}
                      onClick={() => navigate('/appointments')}
                      className="flex items-center justify-between rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-2.5 cursor-pointer hover:border-blue-500/40 transition-colors"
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

              {/* Monthly Official Occasions Summary */}
              {monthHolidays.length > 0 && (
                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 space-y-1.5">
                  <div className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
                    مناسبت‌های مهم {JALALI_MONTHS[viewMonth - 1]} {toPersianDigits(viewYear)}:
                  </div>
                  <div className="max-h-28 overflow-y-auto space-y-1">
                    {monthHolidays.map((c) =>
                      c.occasions.map((o) => (
                        <button
                          key={`${c.key}-${o.title}`}
                          type="button"
                          onClick={() => setSelectedKey(c.key)}
                          className="flex w-full items-center justify-between rounded-lg px-2 py-1 text-[11px] hover:bg-white dark:hover:bg-slate-900 transition-colors cursor-pointer text-right"
                        >
                          <span
                            className={cn(
                              'truncate font-medium',
                              o.isHoliday
                                ? 'text-rose-600 dark:text-rose-400 font-bold'
                                : 'text-slate-600 dark:text-slate-300'
                            )}
                          >
                            {o.title}
                          </span>
                          <span className="shrink-0 text-[10px] font-bold text-slate-400 mr-2">
                            {toPersianDigits(c.jd)} {JALALI_MONTHS[c.jm - 1]}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </Card.Content>
    </Card>
  )
}
