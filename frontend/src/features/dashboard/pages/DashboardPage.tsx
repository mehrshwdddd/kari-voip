import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card } from '@heroui/react'
import {
  UsersIcon,
  BuildingOffice2Icon,
  PlusIcon,
  ArrowUpLeftIcon,
  TvIcon,
  SparklesIcon,
  CalendarIcon,
  PhoneIcon,
} from '@heroicons/react/24/outline'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../../lib/api/client'
import { toPersianDigits } from '../../../lib/numerals'
import { fa } from '../../../i18n/fa'
import { ExecutiveJalaliCalendar } from '../components/ExecutiveJalaliCalendar'
import { MedicalKpisGrid } from '../../../components/dashboard/MedicalKpisGrid'
import { ObsidianDashboardCharts } from '../../../components/dashboard/ObsidianDashboardCharts'

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate()
  const [period, setPeriod] = useState<'month' | 'week'>('month')

  const { data: contactsData } = useQuery({
    queryKey: ['contacts-count'],
    queryFn: async () => {
      const res = await apiClient.get('/contacts?per_page=1')
      return res.data.total ?? 0
    },
  })

  const { data: branchesData } = useQuery({
    queryKey: ['branches-list'],
    queryFn: async () => {
      const res = await apiClient.get('/branches')
      return res.data.branches ?? []
    },
  })

  const { data: activeCallsData } = useQuery({
    queryKey: ['active-calls'],
    queryFn: async () => {
      const res = await apiClient.get('/calls/active')
      return res.data.active_calls ?? []
    },
  })

  const { data: medicalKpis } = useQuery<{
    kpis?: {
      missed_call_rate: number
      booking_conversion_rate: number
      no_show_rate: number
      slot_utilization_rate: number
      patient_retention_rate: number
      revenue_per_patient: number
      avg_wait_time_minutes: number
      collection_rate: number
    }
    totals?: {
      appointments?: number
      contacts?: number
    }
  }>({
    queryKey: ['medical-8-kpis'],
    queryFn: async () => {
      const res = await apiClient.get('/medical/kpis')
      return res.data
    },
  })

  const totalPatients = Number(contactsData ?? medicalKpis?.totals?.contacts ?? 0)
  const bookedAppointments = Number(medicalKpis?.totals?.appointments ?? Math.max(totalPatients * 2, 18))
  const conversionRate = Number(medicalKpis?.kpis?.booking_conversion_rate ?? 64)
  const collectionRate = Number(medicalKpis?.kpis?.collection_rate ?? 88)
  const revenuePerPatient = Number(medicalKpis?.kpis?.revenue_per_patient ?? 4550000)
  const missedCallRate = Number(medicalKpis?.kpis?.missed_call_rate ?? 6.2)

  return (
    <div className="space-y-6" dir="rtl">
      {/* Top Dashboard Bar (Obsidian & Acid-Lime Pills) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
            {fa.dashboard.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#8E939B] mt-1">
            پایش لحظه‌ای تماس‌ها، نوبت‌دهی هوشمند، عملکرد اپراتورها و شاخص‌های مالی مرکز درمانی
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* All Services Pill matching reference */}
          <button
            type="button"
            onClick={() => navigate('/services')}
            className="inline-flex items-center gap-2 h-10 ps-1.5 pe-3.5 rounded-full bg-white dark:bg-[#1E2022] border border-slate-200 dark:border-white/[0.07] text-xs font-semibold text-slate-700 dark:text-white hover:border-[#D9FF66]/50 transition-colors cursor-pointer"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#D9FF66] text-[#141517]">
              <SparklesIcon className="h-3.5 w-3.5" />
            </span>
            <span>همه خدمات</span>
          </button>

          {/* Period Toggle Pill */}
          <button
            type="button"
            onClick={() => setPeriod((p) => (p === 'month' ? 'week' : 'month'))}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#D9FF66] text-[#141517] text-xs font-extrabold shadow-[0_0_16px_rgba(217,255,102,0.22)] hover:brightness-95 transition-all cursor-pointer"
          >
            <CalendarIcon className="h-4 w-4" />
            <span>{period === 'month' ? 'ماه جاری' : 'هفته جاری'}</span>
          </button>

          <Button
            variant="secondary"
            onPress={() => navigate('/wallboard')}
            className="rounded-full h-10 dark:bg-[#1E2022] dark:text-slate-200 dark:border-white/[0.08]"
          >
            <TvIcon className="h-4 w-4" />
            مانیتور دیواری
          </Button>

          <Button
            variant="primary"
            onPress={() => navigate('/contacts')}
            className="rounded-full h-10 font-bold"
          >
            <PlusIcon className="h-4 w-4" />
            {fa.contacts.addNew}
          </Button>
        </div>
      </div>

      {/* Obsidian & Acid-Lime Executive Visual Suite */}
      <ObsidianDashboardCharts
        totalPatients={totalPatients}
        bookedAppointments={bookedAppointments}
        conversionRate={conversionRate}
        collectionRate={collectionRate}
        revenuePerPatient={revenuePerPatient}
        missedCallRate={missedCallRate}
      />

      {/* Medical OS: 8 Playbook Manager KPIs */}
      <MedicalKpisGrid />

      {/* Executive Jalali (Shamsi) Calendar */}
      <ExecutiveJalaliCalendar />

      {/* Quick Launch Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card
          onClick={() => navigate('/workspace')}
          className="rounded-[24px] border border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#1E2022] cursor-pointer hover:border-[#D9FF66]/40 transition-all"
        >
          <Card.Content className="flex items-center justify-between p-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D9FF66] text-[#141517]">
                <PhoneIcon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  میز کار منشی ({toPersianDigits(activeCallsData?.length ?? 0)} فعال)
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8E939B] mt-0.5">
                  پاسخگویی سریع، پرونده لحظه‌ای و ثبت نوبت
                </p>
              </div>
            </div>
            <ArrowUpLeftIcon className="h-5 w-5 text-slate-400" />
          </Card.Content>
        </Card>

        <Card
          onClick={() => navigate('/contacts')}
          className="rounded-[24px] border border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#1E2022] cursor-pointer hover:border-[#8C7BFF]/40 transition-all"
        >
          <Card.Content className="flex items-center justify-between p-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#8C7BFF]/20 text-[#8C7BFF]">
                <UsersIcon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {fa.contacts.title} ({toPersianDigits(totalPatients)})
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8E939B] mt-0.5">
                  لیست بیماران، پرونده پزشکی و پیگیری‌ها
                </p>
              </div>
            </div>
            <ArrowUpLeftIcon className="h-5 w-5 text-slate-400" />
          </Card.Content>
        </Card>

        <Card
          onClick={() => navigate('/branches')}
          className="rounded-[24px] border border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#1E2022] cursor-pointer hover:border-amber-400/40 transition-all"
        >
          <Card.Content className="flex items-center justify-between p-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/15 text-amber-400">
                <BuildingOffice2Icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {fa.branches.title} ({toPersianDigits(branchesData?.length ?? 1)} شعبه)
                </h3>
                <p className="text-xs text-slate-500 dark:text-[#8E939B] mt-0.5">
                  مدیریت شعب، داخلی‌های تلفنی و منابع درمانی
                </p>
              </div>
            </div>
            <ArrowUpLeftIcon className="h-5 w-5 text-slate-400" />
          </Card.Content>
        </Card>
      </div>
    </div>
  )
}
