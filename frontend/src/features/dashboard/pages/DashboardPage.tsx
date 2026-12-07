import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Chip } from '@heroui/react'
import {
  UsersIcon,
  BuildingOffice2Icon,
  PhoneIcon,
  SignalIcon,
  PlusIcon,
  ArrowUpLeftIcon,
  ArrowTrendingUpIcon,
  TvIcon,
} from '@heroicons/react/24/outline'
import { useQuery } from '@tanstack/react-query'
import { apiClient } from '../../../lib/api/client'
import { toPersianDigits } from '../../../lib/numerals'
import { fa } from '../../../i18n/fa'
import { ExecutiveJalaliCalendar } from '../components/ExecutiveJalaliCalendar'
import { MedicalKpisGrid } from '../../../components/dashboard/MedicalKpisGrid'

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate()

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

  return (
    <div className="space-y-6" dir="rtl">
      {/* Top Welcome & Quick Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-slate-100">
            {fa.dashboard.title}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            سیستم ارتباط صوتی، تقویم اجرایی و پرونده یکپارچه مشتریان آماده به کار است.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="secondary" onPress={() => navigate('/wallboard')}>
            <TvIcon className="h-4 w-4" />
            مانیتور دیواری (TV)
          </Button>
          <Button variant="primary" onPress={() => navigate('/contacts')}>
            <PlusIcon className="h-4 w-4" />
            {fa.contacts.addNew}
          </Button>
        </div>
      </div>

      {/* Medical OS: 8 Playbook Manager KPIs */}
      <MedicalKpisGrid />

      {/* Metrics Row (Compact 2-Column on Mobile, 4-Column on Desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl">
          <Card.Content className="flex items-center justify-between p-3.5 sm:p-5 gap-2">
            <div className="min-w-0">
              <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 block truncate">
                {fa.dashboard.totalContacts}
              </span>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {toPersianDigits(contactsData ?? 0)}
              </div>
              <div className="hidden sm:flex items-center gap-1 text-[11px] text-emerald-600 font-medium mt-1">
                <ArrowTrendingUpIcon className="h-3.5 w-3.5" />
                <span>ثبت‌شده در CRM</span>
              </div>
            </div>
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600">
              <UsersIcon className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
          </Card.Content>
        </Card>

        <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl">
          <Card.Content className="flex items-center justify-between p-3.5 sm:p-5 gap-2">
            <div className="min-w-0">
              <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 block truncate">
                {fa.branches.activeCount}
              </span>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {toPersianDigits(branchesData?.length ?? 1)}
              </div>
              <div className="hidden sm:block text-[11px] text-slate-400 mt-1">مراکز تحت پوشش</div>
            </div>
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600">
              <BuildingOffice2Icon className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
          </Card.Content>
        </Card>

        <Card
          onClick={() => navigate('/workspace')}
          className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl cursor-pointer hover:border-emerald-500/40 transition-colors"
        >
          <Card.Content className="flex items-center justify-between p-3.5 sm:p-5 gap-2">
            <div className="min-w-0">
              <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 block truncate">
                {fa.dashboard.activeCalls}
              </span>
              <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 mt-1">
                {toPersianDigits(activeCallsData?.length ?? 0)}
              </div>
              <div className="hidden sm:block text-[11px] text-emerald-600 font-medium mt-1">
                ورود به میز کار منشی
              </div>
            </div>
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600">
              <PhoneIcon className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
          </Card.Content>
        </Card>

        <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl">
          <Card.Content className="flex items-center justify-between p-3.5 sm:p-5 gap-2">
            <div className="min-w-0">
              <span className="text-[11px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 block truncate">
                {fa.dashboard.systemHealth}
              </span>
              <div className="mt-1.5">
                <Chip size="sm" variant="soft" color="success">
                  برخط (Online)
                </Chip>
              </div>
              <div className="hidden sm:block text-[11px] text-slate-400 mt-1">
                پاسخگویی &lt; ۳۰ms
              </div>
            </div>
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <SignalIcon className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
          </Card.Content>
        </Card>
      </div>

      {/* Executive Jalali (Shamsi) Calendar */}
      <ExecutiveJalaliCalendar />

      {/* Quick Launch Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card
          onClick={() => navigate('/contacts')}
          className="border border-blue-200/70 dark:border-blue-900/40 bg-white dark:bg-slate-900 cursor-pointer hover:shadow-md transition-all"
        >
          <Card.Content className="flex items-center justify-between p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
                <UsersIcon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {fa.contacts.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  مشاهده لیست مخاطبین، یادداشت‌های پیگیری، جستجو و ویرایش
                </p>
              </div>
            </div>
            <ArrowUpLeftIcon className="h-5 w-5 text-slate-400" />
          </Card.Content>
        </Card>

        <Card
          onClick={() => navigate('/branches')}
          className="border border-amber-200/70 dark:border-amber-900/40 bg-white dark:bg-slate-900 cursor-pointer hover:shadow-md transition-all"
        >
          <Card.Content className="flex items-center justify-between p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-600 text-white shadow-md shadow-amber-500/20">
                <BuildingOffice2Icon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {fa.branches.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  مدیریت شعب، داخلی‌های تلفنی و تنظیمات اختصاصی هر مرکز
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
