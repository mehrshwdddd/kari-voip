import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { Card, Chip } from '@heroui/react'
import { apiClient } from '../../lib/api/client'
import { formatToman } from '../../lib/currency'
import { toPersianDigits } from '../../lib/numerals'

export const MedicalKpisGrid: React.FC = () => {
  const { data } = useQuery<{
    kpis: {
      missed_call_rate: number
      booking_conversion_rate: number
      no_show_rate: number
      slot_utilization_rate: number
      patient_retention_rate: number
      revenue_per_patient: number
      avg_wait_time_minutes: number
      collection_rate: number
    }
    totals: {
      beds_available: number
      beds_total: number
      or_available: number
      or_total: number
    }
  }>({
    queryKey: ['medical-8-kpis'],
    queryFn: async () => {
      const res = await apiClient.get('/medical/kpis')
      return res.data
    },
  })

  if (!data?.kpis) return null

  const items = [
    { label: 'نرخ تماس از دست رفته', value: `${toPersianDigits(data.kpis.missed_call_rate)}٪`, tone: data.kpis.missed_call_rate > 15 ? 'danger' : 'success' },
    { label: 'تبدیل تماس به نوبت', value: `${toPersianDigits(data.kpis.booking_conversion_rate)}٪`, tone: 'accent' },
    { label: 'نرخ عدم حضور (No-Show)', value: `${toPersianDigits(data.kpis.no_show_rate)}٪`, tone: data.kpis.no_show_rate > 15 ? 'warning' : 'success' },
    { label: 'ضریب اشغال اسلات', value: `${toPersianDigits(data.kpis.slot_utilization_rate)}٪`, tone: 'accent' },
    { label: 'نرخ بازگشت بیمار', value: `${toPersianDigits(data.kpis.patient_retention_rate)}٪`, tone: 'success' },
    { label: 'درآمد به ازای هر بیمار', value: formatToman(data.kpis.revenue_per_patient), tone: 'accent' },
    { label: 'میانگین زمان انتظار', value: `${toPersianDigits(data.kpis.avg_wait_time_minutes)} دقیقه`, tone: 'warning' },
    { label: 'نرخ وصول مالی', value: `${toPersianDigits(data.kpis.collection_rate)}٪`, tone: 'success' },
  ] as const

  return (
    <div className="space-y-3" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-black text-slate-800 dark:text-slate-200">
          شاخص‌های کلیدی عملکرد مرکز درمانی (۸ KPI مدیریتی — ۳۰ روز اخیر)
        </h2>
        <div className="flex items-center gap-2">
          {(data.totals?.beds_total ?? 0) > 0 && (
            <Chip size="sm" variant="soft" color="warning">
              تخت خالی: {toPersianDigits(data.totals.beds_available)} از {toPersianDigits(data.totals.beds_total)}
            </Chip>
          )}
          {(data.totals?.or_total ?? 0) > 0 && (
            <Chip size="sm" variant="soft" color="danger">
              اتاق عمل آزاد: {toPersianDigits(data.totals.or_available)} از {toPersianDigits(data.totals.or_total)}
            </Chip>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {items.map((kpi, idx) => (
          <Card
            key={kpi.label}
            className="rounded-[22px] border border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#1E2022] hover:border-[#8C7BFF]/45 transition-all p-3.5 space-y-1.5"
          >
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">{kpi.label}</div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-base font-black text-slate-900 dark:text-white tabular-nums">{kpi.value}</span>
              <span
                className={
                  idx % 2 === 0
                    ? 'rounded-full bg-[#D9FF66]/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-[#D9FF66]'
                    : 'rounded-full bg-[#8C7BFF]/18 px-2 py-0.5 text-[10px] font-extrabold text-[#6D5CE7] dark:text-[#B8ACFF]'
                }
              >
                زنده
              </span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
