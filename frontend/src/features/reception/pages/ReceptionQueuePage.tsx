import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip } from '@heroui/react'
import {
  BuildingStorefrontIcon,
  ClockIcon,
  ForwardIcon,
  PlusIcon,
  UserGroupIcon,
} from '@heroicons/react/24/outline'
import { apiClient } from '../../../lib/api/client'
import { LiquidTabBar } from '../../../components/uiarc/LiquidTabBar'
import { notify } from '../../../lib/notify'
import { toPersianDigits } from '../../../lib/numerals'
import { Select } from '../../../components/ui/Select'

interface QueueAppointment {
  id: number
  booking_number: string
  starts_at: string
  queue_status: string
  contact?: { id: number; first_name: string; last_name?: string; phone_primary: string }
  service?: { id: number; name: string; price?: number }
  staff?: { id: number; name: string }
}

interface ClinicalResource {
  id: number
  name: string
  resource_type: 'exam_room' | 'chair' | 'device' | 'bed' | 'operating_room'
  department?: string
  status: 'available' | 'occupied' | 'cleaning' | 'maintenance'
}

const RESOURCE_TYPE_LABELS: Record<string, string> = {
  exam_room: 'اتاق معاینه',
  chair: 'یونیت / صندلی',
  device: 'دستگاه کلینیکی',
  bed: 'تخت بستری',
  operating_room: 'اتاق عمل (OR)',
}

const STATUS_META: Record<string, { label: string; color: 'success' | 'danger' | 'warning' | 'default' }> = {
  available: { label: 'آزاد', color: 'success' },
  occupied: { label: 'اشغال', color: 'danger' },
  cleaning: { label: 'ضدعفونی', color: 'warning' },
  maintenance: { label: 'تعمیر', color: 'default' },
}

export const ReceptionQueuePage: React.FC = () => {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<'queue' | 'resources'>('queue')
  const [resName, setResName] = useState('')
  const [resType, setResType] = useState<'exam_room' | 'chair' | 'device' | 'bed' | 'operating_room'>('exam_room')
  const [resDept, setResDept] = useState('')

  const { data: queueData } = useQuery<{
    columns: Record<'waiting' | 'in_visit' | 'ready_for_payment' | 'completed', QueueAppointment[]>
    stats: {
      total_today: number
      avg_wait_minutes: number
      available_resources: number
      occupied_resources: number
      beds_available: number
      or_available: number
    }
  }>({
    queryKey: ['reception-queue-live'],
    queryFn: async () => {
      const res = await apiClient.get('/reception-queue')
      return res.data
    },
    refetchInterval: 15000,
  })

  const { data: resourcesData } = useQuery<{
    data: ClinicalResource[]
    summary: {
      total: number
      available: number
      occupied: number
      beds_available: number
      beds_total: number
      or_available: number
      or_total: number
    }
  }>({
    queryKey: ['clinical-resources'],
    queryFn: async () => {
      const res = await apiClient.get('/clinical-resources')
      return res.data
    },
  })

  const transitionMutation = useMutation({
    mutationFn: async ({ id, next }: { id: number; next: string }) => {
      const res = await apiClient.post(`/reception-queue/${id}/transition`, {
        queue_status: next,
        auto_create_proforma: true,
      })
      return res.data
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['reception-queue-live'] })
      queryClient.invalidateQueries({ queryKey: ['clinical-resources'] })
      notify.success(
        res.proforma_invoice
          ? 'بیمار به مرحله تسویه منتقل و پیش‌فاکتور خودکار صادر شد'
          : res.message || 'وضعیت صف به‌روزرسانی شد'
      )
    },
  })

  const addResourceMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/clinical-resources', {
        name: resName,
        resource_type: resType,
        department: resDept || null,
      })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinical-resources'] })
      setResName('')
      setResDept('')
      notify.success('منبع درمانی جدید ثبت شد')
    },
  })

  const toggleResStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) =>
      apiClient.put(`/clinical-resources/${id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinical-resources'] })
      notify.info('وضعیت منبع درمانی تغییر کرد')
    },
  })

  const cols: Array<{ key: 'waiting' | 'in_visit' | 'ready_for_payment' | 'completed'; title: string; next?: string; nextLabel?: string }> = [
    { key: 'waiting', title: 'در انتظار پذیرش', next: 'in_visit', nextLabel: 'شروع ویزیت' },
    { key: 'in_visit', title: 'در حال ویزیت / پروسیجر', next: 'ready_for_payment', nextLabel: 'آماده تسویه + پیش‌فاکتور' },
    { key: 'ready_for_payment', title: 'آماده پرداخت / صندوق', next: 'completed', nextLabel: 'ترخیص و تکمیل' },
    { key: 'completed', title: 'تکمیل و ترخیص شده' },
  ]

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <UserGroupIcon className="h-6 w-6 text-blue-600" />
            صف پذیرش زنده و مدیریت منابع درمانی
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            کنترل لحظه‌ای مراجعین سالن انتظار، صدور خودکار پیش‌فاکتور و وضعیت زنده اتاق‌ها، دستگاه‌ها، تخت‌ها و اتاق عمل
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Chip size="sm" variant="soft" color="accent">
            <ClockIcon className="h-3.5 w-3.5 ml-1 inline" />
            میانگین انتظار: {toPersianDigits(queueData?.stats?.avg_wait_minutes ?? 0)} دقیقه
          </Chip>
          <Chip size="sm" variant="soft" color="success">
            منابع آزاد: {toPersianDigits(resourcesData?.summary?.available ?? 0)} / {toPersianDigits(resourcesData?.summary?.total ?? 0)}
          </Chip>
          {(resourcesData?.summary?.beds_total ?? 0) > 0 && (
            <Chip size="sm" variant="soft" color="warning">
              تخت خالی: {toPersianDigits(resourcesData?.summary?.beds_available ?? 0)}
            </Chip>
          )}
          {(resourcesData?.summary?.or_total ?? 0) > 0 && (
            <Chip size="sm" variant="soft" color="danger">
              اتاق عمل آزاد: {toPersianDigits(resourcesData?.summary?.or_available ?? 0)}
            </Chip>
          )}
        </div>
      </div>

      <LiquidTabBar
        layoutId="reception-queue-tabs"
        activeId={tab}
        onChange={(id) => setTab(id as 'queue' | 'resources')}
        items={[
          { id: 'queue', label: 'بورد صف پذیرش امروز', badge: queueData?.stats?.total_today ?? 0 },
          { id: 'resources', label: 'منابع درمانی (اتاق / دستگاه / تخت / اتاق عمل)', badge: resourcesData?.summary?.total ?? 0 },
        ]}
      />

      {tab === 'queue' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {cols.map((col) => {
            const list = queueData?.columns?.[col.key] ?? []
            return (
              <Card key={col.key} className="p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <span className="text-xs font-black text-slate-900 dark:text-white">{col.title}</span>
                  <Chip size="sm" variant="soft" color="accent">{toPersianDigits(list.length)}</Chip>
                </div>

                <div className="space-y-2.5">
                  {list.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 space-y-2"
                    >
                      <div className="text-xs font-black text-slate-900 dark:text-white">
                        {item.contact?.first_name} {item.contact?.last_name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.service?.name} • {item.staff?.name}
                      </div>
                      {col.next && (
                        <Button
                          size="sm"
                          variant="primary"
                          className="w-full text-[11px]"
                          isDisabled={transitionMutation.isPending}
                          onPress={() => transitionMutation.mutate({ id: item.id, next: col.next! })}
                        >
                          <ForwardIcon className="h-3.5 w-3.5" />
                          {col.nextLabel}
                        </Button>
                      )}
                    </div>
                  ))}
                  {list.length === 0 && (
                    <div className="py-6 text-center text-[11px] text-slate-400">موردی در این ستون نیست</div>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <div className="space-y-4">
          <Card className="p-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                placeholder="نام منبع (مثلاً تخت ۱۰۲ یا اتاق عمل ۱ یا لیزر الکس)"
                value={resName}
                onChange={(e) => setResName(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
              />
              <Select
                value={resType}
                onChange={(e) => setResType(e.target.value as any)}
                className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold"
              >
                {Object.entries(RESOURCE_TYPE_LABELS).map(([k, l]) => (
                  <option key={k} value={k}>{l}</option>
                ))}
              </Select>
              <input
                placeholder="بخش / دپارتمان (اختیاری)"
                value={resDept}
                onChange={(e) => setResDept(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
              />
              <Button
                size="sm"
                variant="primary"
                isDisabled={!resName.trim() || addResourceMutation.isPending}
                onPress={() => addResourceMutation.mutate()}
              >
                <PlusIcon className="h-4 w-4" />
                افزودن منبع درمانی
              </Button>
            </div>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(resourcesData?.data ?? []).map((r) => {
              const st = STATUS_META[r.status] || STATUS_META.available
              return (
                <Card key={r.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BuildingStorefrontIcon className="h-5 w-5 text-blue-600 shrink-0" />
                      <div>
                        <div className="text-xs font-black text-slate-900 dark:text-white">{r.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {RESOURCE_TYPE_LABELS[r.resource_type]} {r.department ? `• ${r.department}` : ''}
                        </div>
                      </div>
                    </div>
                    <Chip size="sm" variant="soft" color={st.color}>{st.label}</Chip>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(['available', 'occupied', 'cleaning', 'maintenance'] as const).map((nextSt) => (
                      <button
                        key={nextSt}
                        type="button"
                        onClick={() => toggleResStatusMutation.mutate({ id: r.id, status: nextSt })}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-[10px] font-bold hover:border-blue-500 cursor-pointer"
                      >
                        {STATUS_META[nextSt].label}
                      </button>
                    ))}
                  </div>
                </Card>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
