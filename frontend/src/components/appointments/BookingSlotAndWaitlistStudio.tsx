import React, { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BellAlertIcon, ClockIcon, LockClosedIcon, PhoneIcon, QueueListIcon, SparklesIcon } from '@heroicons/react/24/outline'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Combobox } from '../ui/Combobox'
import { Input } from '../ui/Input'
import { Slider } from '../ui/Slider'
import { StatusIcon, waitlistStatusMeta } from '../ui/StatusIcon'
import { Skeleton } from '../ui/Skeleton'
import { HoldCountdown } from './HoldCountdown'
import { JalaliDatePicker } from '../vibefarsi/JalaliDatePicker'
import { apiClient } from '../../lib/api/client'
import { useSoftphoneStore } from '../../stores/softphoneStore'
import { notify } from '../../lib/notify'
import { toPersianDigits } from '../../lib/numerals'
import { cn } from '../../lib/utils'
import type { Contact, ServiceItem, StaffMember, TimeSlot } from '../../types'

export interface WaitlistEntry {
  id: number
  preferred_date: string
  preferred_time_window?: string | null
  status: string
  priority?: number
  notes?: string | null
  contact?: { id: number; first_name: string; last_name?: string | null; phone_primary: string }
  service?: { id: number; name: string }
  staff?: { id: number; name: string } | null
}

interface SlotsResponse {
  is_closed: boolean
  reason: string | null
  rule_source?: string
  work_start?: string | null
  work_end?: string | null
  breaks?: Array<{ start: string; end: string; label?: string | null; source?: string }>
  duration_minutes?: number
  buffer_before_minutes?: number
  buffer_after_minutes?: number
  capacity_per_slot?: number
  capacity_per_day?: number | null
  remaining_day_capacity?: number | null
  slots: TimeSlot[]
}

interface Props {
  services: ServiceItem[]
  staffList: StaffMember[]
  contacts: Contact[]
  onConvertWaitlist?: (entry: WaitlistEntry) => void
}

const POLICY_LABELS: Record<string, string> = {
  GLOBAL: 'پیش‌فرض سیستم',
  SERVICE: 'تنظیمات خدمت',
  STAFF: 'برنامه کاری کارشناس',
  STAFF_SERVICE: 'رابطه خدمت و کارشناس',
  EXCEPTION: 'استثنا / تعطیلی',
}

function todayIso(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function fullName(contact?: Contact | null): string {
  if (!contact) return ''
  return contact.full_name || `${contact.first_name || ''} ${contact.last_name || ''}`.trim()
}

export const BookingSlotAndWaitlistStudio: React.FC<Props> = ({
  services,
  staffList,
  contacts,
  onConvertWaitlist,
}) => {
  const queryClient = useQueryClient()
  const { dialFromWorkspace } = useSoftphoneStore()

  const [serviceId, setServiceId] = useState(String(services[0]?.id || ''))
  const [staffId, setStaffId] = useState(String(staffList[0]?.id || ''))
  const [dateStr, setDateStr] = useState(todayIso())
  const [waitContactId, setWaitContactId] = useState(String(contacts[0]?.id || ''))
  const [waitNotes, setWaitNotes] = useState('')
  const [waitWindow, setWaitWindow] = useState('')
  const [waitPriority, setWaitPriority] = useState(0)
  const [heldSlot, setHeldSlot] = useState<{ starts_at: string; expires_at: string; token?: string } | null>(null)

  const effectiveServiceId = serviceId || String(services[0]?.id || '')
  const effectiveStaffId = staffId || String(staffList[0]?.id || '')

  const { data: slotsData, isFetching: slotsLoading, refetch: refetchSlots } = useQuery<SlotsResponse>({
    queryKey: ['booking-v4-slots', effectiveServiceId, effectiveStaffId, dateStr],
    queryFn: async () => {
      const res = await apiClient.get(
        `/booking-v4/slots?service_id=${effectiveServiceId}&staff_id=${effectiveStaffId}&date=${dateStr}`
      )
      return res.data
    },
    enabled: Boolean(effectiveServiceId && effectiveStaffId && dateStr),
    refetchInterval: 20000,
  })

  const { data: waitlistData } = useQuery<{ data: WaitlistEntry[] }>({
    queryKey: ['booking-v4-waitlists'],
    queryFn: async () => {
      const res = await apiClient.get('/booking-v4/waitlists')
      return res.data
    },
    refetchInterval: 25000,
  })

  const holdMutation = useMutation({
    mutationFn: async (startsAt: string) => {
      const res = await apiClient.post('/booking-v4/holds', {
        service_id: Number(effectiveServiceId),
        staff_id: Number(effectiveStaffId),
        starts_at: startsAt,
        contact_id: waitContactId ? Number(waitContactId) : undefined,
        ttl_minutes: 5,
      })
      return res.data
    },
    onSuccess: (res, startsAt) => {
      const hold = res?.data ?? res
      setHeldSlot({
        starts_at: startsAt,
        expires_at: hold?.expires_at ?? new Date(Date.now() + 5 * 60 * 1000).toISOString(),
        token: hold?.token,
      })
      refetchSlots()
      notify.success(res?.message || 'اسلات به مدت ۵ دقیقه قفل موقت شد')
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'امکان قفل موقت اسلات نیست'
      notify.error(message)
    },
  })

  const addWaitlistMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/booking-v4/waitlists', {
        contact_id: Number(waitContactId || contacts[0]?.id),
        service_id: Number(effectiveServiceId),
        staff_id: effectiveStaffId ? Number(effectiveStaffId) : null,
        preferred_date: dateStr,
        preferred_time_window: waitWindow || null,
        priority: waitPriority,
        notes: waitNotes || null,
      })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['booking-v4-waitlists'] })
      setWaitNotes('')
      setWaitWindow('')
      notify.success('مشتری در لیست انتظار ثبت شد')
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'ثبت در لیست انتظار انجام نشد'
      notify.error(message)
    },
  })

  const waitlistStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const res = await apiClient.put(`/booking-v4/waitlists/${id}`, { status })
      return res.data
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['booking-v4-waitlists'] })
      notify.success(res?.message || 'وضعیت لیست انتظار به‌روزرسانی شد')
    },
    onError: () => notify.error('به‌روزرسانی وضعیت لیست انتظار انجام نشد'),
  })

  const dialWaitlistClient = (phone?: string) => {
    if (!phone) return
    dialFromWorkspace(phone)
    notify.info('شماره مشتری به کیپد سافت‌فون ارسال شد')
  }

  const contactOptions = useMemo(
    () =>
      contacts.map((contact) => ({
        value: String(contact.id),
        label: fullName(contact),
        description: contact.phone_primary ? toPersianDigits(contact.phone_primary) : undefined,
      })),
    [contacts]
  )

  const serviceOptions = useMemo(
    () =>
      services.map((service) => ({
        value: String(service.id),
        label: service.name,
        description: `${toPersianDigits(service.duration_minutes || 30)} دقیقه`,
      })),
    [services]
  )

  const staffOptions = useMemo(
    () => staffList.map((member) => ({ value: String(member.id), label: member.name })),
    [staffList]
  )

  const slots = slotsData?.slots ?? []
  const waitlist = waitlistData?.data ?? []
  const policyLabel = slotsData?.rule_source ? POLICY_LABELS[slotsData.rule_source] || slotsData.rule_source : null

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12" dir="rtl">
      {/* Layered slot picker + atomic SlotHold */}
      <Card className="space-y-4 p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClockIcon className="h-5 w-5 text-[#6D5CE7] dark:text-[#C4BAFF]" />
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                موتور اسلات‌پیکر لایه‌ای + قفل موقت ضد تداخل (SlotHold)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                ترکیب برنامه کارشناس، استراحت‌ها، مرخصی‌ها، ظرفیت هر اسلات و روز
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-bold text-slate-600 dark:border-white/[0.08] dark:bg-[#26282B] dark:text-slate-300">
            <LockClosedIcon className="h-3.5 w-3.5" />
            TTL قفل موقت: ۵ دقیقه
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Combobox
            ariaLabel="انتخاب خدمت"
            options={serviceOptions}
            value={effectiveServiceId}
            onChange={setServiceId}
            placeholder="انتخاب خدمت"
            clearable={false}
          />
          <Combobox
            ariaLabel="انتخاب کارشناس"
            options={staffOptions}
            value={effectiveStaffId}
            onChange={setStaffId}
            placeholder="انتخاب کارشناس"
            clearable={false}
          />
          <JalaliDatePicker value={dateStr} onChange={(iso) => setDateStr(iso)} placeholder="تاریخ نوبت" />
        </div>

        {slotsData && !slotsData.is_closed && (
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
            {policyLabel && (
              <span className="rounded-full bg-[#8C7BFF]/10 px-2.5 py-1 text-[#6D5CE7] dark:text-[#C4BAFF]">
                منبع سیاست: {policyLabel}
              </span>
            )}
            {slotsData.work_start && slotsData.work_end && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-[#26282B]">
                ساعت کاری: {toPersianDigits(slotsData.work_start)} تا {toPersianDigits(slotsData.work_end)}
              </span>
            )}
            {typeof slotsData.duration_minutes === 'number' && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-[#26282B]">
                مدت: {toPersianDigits(slotsData.duration_minutes)} دقیقه
              </span>
            )}
            {typeof slotsData.capacity_per_slot === 'number' && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-[#26282B]">
                ظرفیت اسلات: {toPersianDigits(slotsData.capacity_per_slot)}
              </span>
            )}
            {typeof slotsData.buffer_before_minutes === 'number' && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 dark:bg-[#26282B]">
                بافر: {toPersianDigits(slotsData.buffer_before_minutes)}/{toPersianDigits(slotsData.buffer_after_minutes ?? 0)} دقیقه
              </span>
            )}
            {(slotsData.breaks?.length ?? 0) > 0 && (
              <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                {toPersianDigits(slotsData.breaks?.length ?? 0)} استراحت/مرخصی
              </span>
            )}
          </div>
        )}

        {slotsLoading ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
            {[1, 2, 3, 4, 5].map((item) => (
              <Skeleton key={item} className="h-14 w-full" />
            ))}
          </div>
        ) : slotsData?.is_closed ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center text-xs font-bold text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
            {slotsData.reason || 'این روز غیرکاری است'}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
            {slots.map((slot) => {
              const isMyHold = Boolean(heldSlot && heldSlot.starts_at === slot.starts_at)
              const label = slot.time_label || slot.start_time
              return (
                <button
                  key={slot.starts_at}
                  type="button"
                  disabled={isMyHold || !slot.available || holdMutation.isPending}
                  title={slot.reason || undefined}
                  data-testid={`studio-slot-${label}`}
                  onClick={() => holdMutation.mutate(slot.starts_at)}
                  className={cn(
                    'rounded-xl border p-2.5 text-center transition-all',
                    slot.available
                      ? 'cursor-pointer border-emerald-200 bg-emerald-50/60 hover:border-[#8C7BFF] hover:bg-[#8C7BFF]/10 dark:border-emerald-900/60 dark:bg-emerald-950/20'
                      : isMyHold
                        ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30'
                        : 'cursor-not-allowed border-slate-200 bg-slate-100/80 opacity-60 dark:border-slate-800 dark:bg-slate-900/60'
                  )}
                >
                  <div className="text-xs font-black text-slate-900 dark:text-white" dir="ltr">
                    {label}
                  </div>
                  <div className="mt-0.5 flex items-center justify-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                    {isMyHold ? (
                      <HoldCountdown expiresAt={heldSlot?.expires_at} compact />
                    ) : (slot.held_count ?? 0) > 0 ? (
                      <>
                        <LockClosedIcon className="h-3 w-3 text-amber-500" />
                        <span>قفل موقت</span>
                      </>
                    ) : slot.available ? (
                      <span>ظرفیت: {toPersianDigits(slot.remaining_capacity ?? 1)}</span>
                    ) : (
                      <span>تکمیل</span>
                    )}
                  </div>
                </button>
              )
            })}
            {slots.length === 0 && (
              <div className="col-span-full py-6 text-center text-xs text-slate-400">
                سرویس و کارشناس را انتخاب کنید تا اسلات‌های آزاد محاسبه شوند.
              </div>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3 text-[10px] font-medium text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            آزاد
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            قفل موقت
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
            تکمیل
          </span>
          <span className="ms-auto">برای رزرو، روی اسلات آزاد بزنید تا ۵ دقیقه قفل شود.</span>
        </div>
      </Card>

      {/* Waitlist connected to SIP softphone */}
      <Card className="space-y-4 p-5 lg:col-span-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <QueueListIcon className="h-5 w-5 text-amber-500" />
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">لیست انتظار هوشمند (Waitlist)</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                اولویت‌بندی، اعلام آمادگی و تماس یک‌کلیکی با سافت‌فون
              </p>
            </div>
          </div>
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-black text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
            {toPersianDigits(waitlist.length)}
          </span>
        </div>

        <div className="space-y-2.5 rounded-2xl bg-slate-50 p-3 dark:bg-[#26282B]">
          <Combobox
            ariaLabel="انتخاب مشتری برای لیست انتظار"
            options={contactOptions}
            value={waitContactId}
            onChange={setWaitContactId}
            placeholder="جستجوی مشتری..."
            clearable={false}
          />
          <div className="grid grid-cols-2 gap-2">
            <Input
              aria-label="بازه زمانی دلخواه"
              value={waitWindow}
              onChange={(event) => setWaitWindow(event.target.value)}
              placeholder="بازه دلخواه (مثلاً صبح)"
            />
            <Input
              aria-label="یادداشت لیست انتظار"
              value={waitNotes}
              onChange={(event) => setWaitNotes(event.target.value)}
              placeholder="یادداشت..."
            />
          </div>
          <Slider
            label="اولویت در صف"
            value={waitPriority}
            min={0}
            max={10}
            step={1}
            onChange={setWaitPriority}
          />
          <Button
            variant="primary"
            size="sm"
            className="w-full"
            disabled={!effectiveServiceId || addWaitlistMutation.isPending}
            onClick={() => addWaitlistMutation.mutate()}
          >
            <SparklesIcon className="h-4 w-4" />
            ثبت در صف
          </Button>
        </div>

        <div className="max-h-80 space-y-2.5 overflow-y-auto">
          {waitlist.map((entry) => {
            const meta = waitlistStatusMeta(entry.status)
            const displayName = `${entry.contact?.first_name || ''} ${entry.contact?.last_name || ''}`.trim()
            const canConvert = entry.status !== 'booked' && entry.status !== 'cancelled'
            return (
              <div
                key={entry.id}
                data-testid={`waitlist-entry-${entry.id}`}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-white/[0.06] dark:bg-[#26282B]/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-xs font-black text-slate-900 dark:text-white">{displayName}</span>
                      <StatusIcon tone={meta.tone} label={meta.label} size="badge" />
                      {(entry.priority ?? 0) > 0 && (
                        <span className="rounded-full bg-[#8C7BFF]/12 px-2 py-0.5 text-[10px] font-black text-[#6D5CE7] dark:text-[#C4BAFF]">
                          اولویت {toPersianDigits(entry.priority ?? 0)}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {entry.service?.name || 'خدمت'}
                      {entry.staff?.name ? ` • ${entry.staff.name}` : ''}
                      {entry.preferred_date ? ` • ${toPersianDigits(String(entry.preferred_date).slice(0, 10))}` : ''}
                      {entry.preferred_time_window ? ` • ${entry.preferred_time_window}` : ''}
                    </div>
                  </div>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="تماس با سرویس‌فون"
                    onClick={() => dialWaitlistClient(entry.contact?.phone_primary)}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-700 transition-colors hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                  >
                    <PhoneIcon className="h-3.5 w-3.5" />
                    تماس
                  </button>
                  {entry.status === 'waiting' && (
                    <button
                      type="button"
                      aria-label={`اعلام آمادگی به ${displayName}`}
                      onClick={() => waitlistStatusMutation.mutate({ id: entry.id, status: 'notified' })}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 text-[11px] font-bold text-amber-700 transition-colors hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
                    >
                      <BellAlertIcon className="h-3.5 w-3.5" />
                      اعلام آمادگی
                    </button>
                  )}
                  {canConvert && onConvertWaitlist && (
                    <button
                      type="button"
                      onClick={() => onConvertWaitlist(entry)}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[#8C7BFF]/30 bg-[#8C7BFF]/10 px-2.5 text-[11px] font-bold text-[#6D5CE7] transition-colors hover:bg-[#8C7BFF]/20 dark:text-[#C4BAFF]"
                    >
                      تبدیل به نوبت
                    </button>
                  )}
                </div>
              </div>
            )
          })}
          {waitlist.length === 0 && (
            <div className="py-6 text-center text-xs text-slate-400">لیست انتظار خالی است.</div>
          )}
        </div>
      </Card>
    </div>
  )
}
