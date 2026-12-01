import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip } from '@heroui/react'
import {
  ClockIcon,
  LockClosedIcon,
  PhoneIcon,
  QueueListIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline'
import { apiClient } from '../../lib/api/client'
import { JalaliDatePicker } from '../vibefarsi/JalaliDatePicker'
import { useSoftphoneStore } from '../../stores/softphoneStore'
import { notify } from '../../lib/notify'
import { cn } from '../../lib/utils'

interface SlotItem {
  starts_at: string
  ends_at: string
  time_label: string
  end_label: string
  available: boolean
  remaining_capacity: number
  held_count: number
}

interface WaitlistEntry {
  id: number
  preferred_date: string
  preferred_time_window?: string
  status: string
  notes?: string
  contact?: { id: number; first_name: string; last_name?: string | null; phone_primary: string }
  service?: { id: number; name: string }
  staff?: { id: number; name: string }
}

interface Props {
  services: Array<{ id: number; name: string; price?: number | string }>
  staffList: Array<{ id: number; name: string }>
  contacts: Array<{ id: number; first_name: string; last_name?: string | null; phone_primary: string }>
}

export const BookingSlotAndWaitlistStudio: React.FC<Props> = ({
  services,
  staffList,
  contacts,
}) => {
  const queryClient = useQueryClient()
  const { dialFromWorkspace } = useSoftphoneStore()

  const [serviceId, setServiceId] = useState(String(services[0]?.id || ''))
  const [staffId, setStaffId] = useState(String(staffList[0]?.id || ''))
  const [dateStr, setDateStr] = useState(new Date().toISOString().slice(0, 10))
  const [waitContactId, setWaitContactId] = useState(String(contacts[0]?.id || ''))
  const [waitNotes, setWaitNotes] = useState('')

  const effectiveServiceId = serviceId || String(services[0]?.id || '')
  const effectiveStaffId = staffId || String(staffList[0]?.id || '')

  const { data: slotsData, isFetching: slotsLoading, refetch: refetchSlots } = useQuery<{
    is_closed: boolean
    reason: string | null
    capacity_per_slot: number
    slots: SlotItem[]
  }>({
    queryKey: ['booking-v4-slots', effectiveServiceId, effectiveStaffId, dateStr],
    queryFn: async () => {
      const res = await apiClient.get(
        `/booking-v4/slots?service_id=${effectiveServiceId}&staff_id=${effectiveStaffId}&date=${dateStr}`
      )
      return res.data
    },
    enabled: Boolean(effectiveServiceId && effectiveStaffId && dateStr),
  })

  const { data: waitlistData } = useQuery<{ data: WaitlistEntry[] }>({
    queryKey: ['booking-v4-waitlists'],
    queryFn: async () => {
      const res = await apiClient.get('/booking-v4/waitlists')
      return res.data
    },
  })

  const holdMutation = useMutation({
    mutationFn: async (startsAt: string) => {
      const res = await apiClient.post('/booking-v4/holds', {
        service_id: Number(effectiveServiceId),
        staff_id: Number(effectiveStaffId),
        starts_at: startsAt,
        ttl_minutes: 5,
      })
      return res.data
    },
    onSuccess: (res) => {
      refetchSlots()
      notify.success(res.message || 'اسلات به مدت ۵ دقیقه قفل موقت شد')
    },
    onError: (err: any) => notify.error(err.response?.data?.message || 'امکان قفل موقت اسلات نیست'),
  })

  const addWaitlistMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/booking-v4/waitlists', {
        contact_id: Number(waitContactId || contacts[0]?.id),
        service_id: Number(effectiveServiceId),
        staff_id: effectiveStaffId ? Number(effectiveStaffId) : null,
        preferred_date: dateStr,
        notes: waitNotes || null,
      })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['booking-v4-waitlists'] })
      setWaitNotes('')
      notify.success('مشتری در لیست انتظار ثبت شد')
    },
  })

  const dialWaitlistClient = (phone?: string) => {
    if (!phone) return
    dialFromWorkspace(phone)
    notify.info('شماره مشتری به کیپد سافت‌فون ارسال شد')
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5" dir="rtl">
      {/* 4-Layer Live Slot Picker + Atomic SlotHold */}
      <Card className="lg:col-span-7 p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <ClockIcon className="h-5 w-5 text-blue-600" />
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                موتور اسلات‌پیکر ۴ لایه + قفل موقت ضد تداخل (SlotHold)
              </h3>
              <p className="text-[11px] text-slate-500">
                محاسبه خودکار شیفت کارشناس، استراحت‌ها، مرخصی‌ها و ظرفیت هر اسلات
              </p>
            </div>
          </div>
          <Chip size="sm" variant="soft" color="accent">
            TTL قفل موقت: ۵ دقیقه
          </Chip>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            aria-label="انتخاب خدمت"
            value={effectiveServiceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold"
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="انتخاب کارشناس"
            value={effectiveStaffId}
            onChange={(e) => setStaffId(e.target.value)}
            className="h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold"
          >
            {staffList.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
              </option>
            ))}
          </select>

          <JalaliDatePicker value={dateStr} onChange={setDateStr} placeholder="تاریخ نوبت" />
        </div>

        {slotsLoading ? (
          <div className="py-8 text-center text-xs text-slate-400">در حال محاسبه اسلات‌های خالی...</div>
        ) : slotsData?.is_closed ? (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 p-4 text-center text-xs font-bold text-rose-600">
            {slotsData.reason || 'این روز غیرکاری است'}
          </div>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
            {(slotsData?.slots ?? []).map((slot) => (
              <button
                key={slot.starts_at}
                type="button"
                disabled={!slot.available || holdMutation.isPending}
                onClick={() => holdMutation.mutate(slot.starts_at)}
                className={cn(
                  'rounded-xl border p-2.5 text-center transition-all cursor-pointer',
                  slot.available
                    ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/40'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/60 opacity-50 cursor-not-allowed'
                )}
              >
                <div className="text-xs font-black text-slate-900 dark:text-white" dir="ltr">
                  {slot.time_label}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5 flex items-center justify-center gap-1">
                  {slot.held_count > 0 ? (
                    <>
                      <LockClosedIcon className="h-3 w-3 text-amber-500" />
                      <span>قفل موقت</span>
                    </>
                  ) : slot.available ? (
                    <span>ظرفیت: {slot.remaining_capacity}</span>
                  ) : (
                    <span>تکمیل</span>
                  )}
                </div>
              </button>
            ))}
            {(slotsData?.slots ?? []).length === 0 && (
              <div className="col-span-full py-6 text-center text-xs text-slate-400">
                سرویس و کارشناس را انتخاب کنید تا اسلات‌های آزاد محاسبه شوند.
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Smart Waitlist Connected to SIP Softphone */}
      <Card className="lg:col-span-5 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <QueueListIcon className="h-5 w-5 text-amber-500" />
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              لیست انتظار هوشمند (Waitlist)
            </h3>
            <p className="text-[11px] text-slate-500">
              در صورت کنسلی نوبت، با یک کلیک از اینجا تماس بگیرید
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <select
            value={waitContactId}
            onChange={(e) => setWaitContactId(e.target.value)}
            className="flex-1 h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs"
          >
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.first_name} {c.last_name || ''} ({c.phone_primary})
              </option>
            ))}
          </select>
          <Button
            variant="primary"
            size="sm"
            isDisabled={!effectiveServiceId || addWaitlistMutation.isPending}
            onPress={() => addWaitlistMutation.mutate()}
          >
            <SparklesIcon className="h-4 w-4" />
            ثبت در صف
          </Button>
        </div>

        <div className="space-y-2 max-h-64 overflow-y-auto">
          {(waitlistData?.data ?? []).map((w) => (
            <div
              key={w.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3"
            >
              <div className="min-w-0">
                <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                  {w.contact?.first_name} {w.contact?.last_name}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {w.service?.name} — تاریخ: {w.preferred_date?.slice(0, 10)}
                </div>
              </div>
              <Button
                isIconOnly
                size="sm"
                variant="secondary"
                aria-label="تماس فوری با مشتری صف انتظار"
                onPress={() => dialWaitlistClient(w.contact?.phone_primary)}
              >
                <PhoneIcon className="h-4 w-4 text-emerald-600" />
              </Button>
            </div>
          ))}
          {(waitlistData?.data ?? []).length === 0 && (
            <div className="py-6 text-center text-xs text-slate-400">
              لیست انتظار خالی است.
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
