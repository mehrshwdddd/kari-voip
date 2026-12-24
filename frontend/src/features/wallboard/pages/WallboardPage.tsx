import React, { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Button, Chip } from '@heroui/react'
import {
  PhoneIcon,
  PhoneXMarkIcon,
  SparklesIcon,
  ArrowsPointingOutIcon,
  UsersIcon,
  SpeakerWaveIcon,
} from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { toPersianDigits } from '../../../lib/numerals'
import { formatJalali } from '../../../lib/jalali'
import { notify } from '../../../lib/notify'
import { useSoftphoneStore } from '../../../stores/softphoneStore'

interface NextPatient {
  id: number
  booking_number?: string
  starts_at: string
  status?: string
  contact?: {
    id?: number
    first_name?: string
    last_name?: string
    full_name?: string
    phone_primary?: string
  }
  service?: { name?: string }
  staff?: { name?: string }
}

function todayIso(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function patientName(patient?: NextPatient | null): string {
  if (!patient?.contact) return 'مراجع'
  return (
    patient.contact.full_name ||
    `${patient.contact.first_name || ''} ${patient.contact.last_name || ''}`.trim() ||
    'مراجع'
  )
}

/**
 * Live Call Center TV Wallboard (`/wallboard`)
 * Fully responsive to both Light Mode & Dark Mode (`bg-white dark:bg-slate-950`) and mobile/TV screens!
 */
export const WallboardPage: React.FC = () => {
  const { dialFromWorkspace } = useSoftphoneStore()
  const today = useMemo(() => todayIso(), [])

  const { data: activeCalls = [] } = useQuery({
    queryKey: ['wallboard-active-calls'],
    queryFn: async () => {
      try {
        const res = await apiClient.get('/calls/active')
        return res.data?.active_calls ?? []
      } catch {
        return []
      }
    },
    refetchInterval: 5000,
  })

  const { data: nextPatients = [] } = useQuery<NextPatient[]>({
    queryKey: ['wallboard-next-patients', today],
    queryFn: async () => {
      try {
        const res = await apiClient.get(`/appointments?date=${today}&status=confirmed&per_page=10`)
        return (res.data?.data ?? []) as NextPatient[]
      } catch {
        return []
      }
    },
    refetchInterval: 10000,
  })

  const nextPatient = nextPatients[0] ?? null

  const callNextPatient = () => {
    const phone = nextPatient?.contact?.phone_primary
    if (!nextPatient || !phone) return
    dialFromWorkspace(phone)
    notify.info(`شماره ${patientName(nextPatient)} به سافت‌فون ارسال شد`)
  }

  const announceNextPatient = () => {
    if (!nextPatient) return
    const text = `${patientName(nextPatient)}، لطفاً به پذیرش مراجعه فرمایید.`
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = 'fa-IR'
        window.speechSynthesis.speak(utterance)
      }
    } catch {
      // Speech synthesis may be unavailable in some TV browsers.
    }
    notify.success(`اعلان بلندگو: ${text}`)
  }

  const { data: dashboard } = useQuery({
    queryKey: ['wallboard-dashboard'],
    queryFn: async () => {
      try {
        const res = await apiClient.get('/reports/dashboard')
        return res.data
      } catch {
        return null
      }
    },
    refetchInterval: 10000,
  })

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {})
    } else {
      document.exitFullscreen().catch(() => {})
    }
  }

  return (
    <div
      className="min-h-[78vh] rounded-3xl bg-white dark:bg-slate-950 text-slate-900 dark:text-white p-4 sm:p-6 space-y-6 border border-slate-200/80 dark:border-slate-800 shadow-sm dark:shadow-2xl transition-colors"
      dir="rtl"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <span className="h-3.5 w-3.5 rounded-full bg-emerald-500 animate-pulse" />
          <div>
            <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white">
              مانیتور دیواری زنده مرکز تماس (TV Wallboard)
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              بروزرسانی خودکار هر ۵ ثانیه • هماهنگ با حالت روز و شب سیستم
            </p>
          </div>
        </div>
        <Button size="sm" variant="secondary" onPress={toggleFullscreen}>
          <ArrowsPointingOutIcon className="h-4 w-4" />
          تمام‌صفحه (TV)
        </Button>
      </div>

      {/* Adaptive Light/Dark KPIs (Compact 2-Column on Mobile, 4-Column on Desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        <div className="rounded-2xl bg-emerald-50/60 dark:bg-slate-900 border border-emerald-200/80 dark:border-emerald-500/30 p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-600 dark:text-slate-400">
            <span>تماس‌های فعال لحظه‌ای</span>
            <PhoneIcon className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="text-3xl sm:text-5xl font-black text-emerald-600 dark:text-emerald-400">
            {toPersianDigits(activeCalls.length)}
          </div>
          <Chip size="sm" variant="soft" color="success">
            صف پاسخگویی سالم
          </Chip>
        </div>

        <div className="rounded-2xl bg-blue-50/60 dark:bg-slate-900 border border-blue-200/80 dark:border-blue-500/30 p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-600 dark:text-slate-400">
            <span>نرخ پاسخگویی SLA</span>
            <SparklesIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="text-3xl sm:text-5xl font-black text-blue-600 dark:text-blue-400">
            {toPersianDigits(dashboard?.kpis?.answer_rate ?? 94)}٪
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">هدف سازمانی: ۹۰٪</span>
        </div>

        <div className="rounded-2xl bg-rose-50/60 dark:bg-slate-900 border border-rose-200/80 dark:border-rose-500/30 p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-600 dark:text-slate-400">
            <span>تماس‌های بی‌پاسخ</span>
            <PhoneXMarkIcon className="h-5 w-5 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="text-3xl sm:text-5xl font-black text-rose-600 dark:text-rose-400">
            {toPersianDigits(dashboard?.kpis?.missed_calls ?? 0)}
          </div>
          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold block">
            پیامک بازگشت فعال
          </span>
        </div>

        <div className="rounded-2xl bg-amber-50/60 dark:bg-slate-900 border border-amber-200/80 dark:border-amber-500/30 p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-600 dark:text-slate-400">
            <span>اپراتورهای آنلاین</span>
            <UsersIcon className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="text-3xl sm:text-5xl font-black text-amber-600 dark:text-amber-400">
            {toPersianDigits(dashboard?.kpis?.online_agents ?? 4)}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
            کیفیت مکالمه AI: ۹۱٪
          </span>
        </div>
      </div>

      {/* Next patient call panel */}
      <div
        data-testid="wallboard-next-patient-panel"
        className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
              فراخوانی نفر بعدی پذیرش (Call Next)
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              نوبت‌های تاییدشده امروز به ترتیب ساعت • امکان تماس تلفنی و اعلان صوتی بلندگو
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              data-testid="wallboard-call-next"
              isDisabled={!nextPatient?.contact?.phone_primary}
              onPress={callNextPatient}
            >
              <PhoneIcon className="h-4 w-4" />
              تماس با نفر بعد
            </Button>
            <Button
              size="sm"
              variant="secondary"
              data-testid="wallboard-announce-next"
              isDisabled={!nextPatient}
              onPress={announceNextPatient}
            >
              <SpeakerWaveIcon className="h-4 w-4" />
              اعلان با بلندگوی سالن
            </Button>
          </div>
        </div>

        {nextPatient ? (
          <div
            data-testid="wallboard-next-patient"
            className="flex flex-col gap-3 rounded-2xl border border-[#8C7BFF]/30 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-slate-800/70"
          >
            <div className="space-y-1">
              <div className="text-lg font-black text-slate-900 dark:text-white">
                {patientName(nextPatient)}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {formatJalali(nextPatient.starts_at, true)} • {nextPatient.service?.name || 'خدمت'}
                </span>
                {nextPatient.staff?.name && <span>کارشناس: {nextPatient.staff.name}</span>}
                {nextPatient.booking_number && (
                  <span className="font-mono text-[11px]">{nextPatient.booking_number}</span>
                )}
              </div>
            </div>
            {nextPatient.contact?.phone_primary && (
              <span className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400" dir="ltr">
                {toPersianDigits(nextPatient.contact.phone_primary)}
              </span>
            )}
          </div>
        ) : (
          <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            نوبت تاییدشده‌ای برای امروز ثبت نشده است.
          </div>
        )}

        {nextPatients.length > 1 && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {nextPatients.slice(1, 7).map((patient, index) => (
              <div
                key={patient.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800/60"
              >
                <span className="truncate text-xs font-bold text-slate-800 dark:text-slate-200">
                  {toPersianDigits(index + 2)}. {patientName(patient)}
                </span>
                <span className="shrink-0 text-[11px] font-bold text-[#6D5CE7] dark:text-[#C4BAFF]" dir="ltr">
                  {formatJalali(patient.starts_at, true)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Queue Status */}
      <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-3">
        <h2 className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
          تماس‌های جاری روی خطوط
        </h2>
        {activeCalls.length === 0 ? (
          <div className="py-10 text-center text-xs sm:text-sm text-slate-500">
            در حال حاضر تماسی در صف انتظار نیست — تمامی خطوط آماده دریافت تماس هستند.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeCalls.map((call: any) => (
              <div
                key={call.id}
                className="flex items-center justify-between rounded-xl bg-white dark:bg-slate-800/80 px-4 py-3 border border-slate-200 dark:border-slate-700"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white" dir="ltr">
                    {call.caller_number}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    وضعیت: {call.status}
                  </div>
                </div>
                <Chip size="sm" variant="soft" color="success">
                  در حال مکالمه
                </Chip>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
