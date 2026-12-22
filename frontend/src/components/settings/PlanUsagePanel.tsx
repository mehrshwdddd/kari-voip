import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { Users, Building2, FolderKanban, HardDrive, ShieldCheck } from 'lucide-react'
import { apiClient } from '../../lib/api/client'
import { Card } from '../ui/Card'
import { Badge } from '../ui/Badge'
import { toPersianDigits } from '../../lib/numerals'

interface PlanUsageResponse {
  plan: {
    tier: string
    license_enforced: boolean
    license_valid: boolean | null
    max_users: number | null
    remaining_users: number | null
    features: string[]
  }
  usage: {
    users: number
    branches: number
    contacts: number
    contact_files: number
    storage_bytes: number
  }
}

const TIER_LABELS: Record<string, string> = {
  community: 'نسخه پایه (Community)',
  starter: 'پلن Starter',
  pro: 'پلن Pro',
  enterprise: 'پلن Enterprise',
}

const FEATURE_LABELS: Record<string, string> = {
  '*': 'همه امکانات',
  crm: 'مدیریت مشتریان',
  appointments: 'نوبت‌دهی',
  billing: 'مالی و فاکتور',
  telephony: 'مرکز تماس',
  portal: 'پورتال بیمار',
  ai_receptionist: 'منشی هوشمند',
  campaigns: 'کمپین‌ها',
  missed_call_recovery: 'بازیابی تماس از دست رفته',
  wallboard: 'مانیتور دیواری',
  whitelabel: 'برند اختصاصی',
  ai_qa: 'ارزیابی کیفیت تماس',
  multi_branch: 'چند شعبه',
  custom_webhooks: 'وب‌هوک اختصاصی',
}

const formatBytes = (bytes: number): string => {
  if (bytes <= 0) return '۰'
  const units = ['بایت', 'کیلوبایت', 'مگابایت', 'گیگابایت']
  const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  return `${toPersianDigits(Math.round(bytes / Math.pow(1024, index)))} ${units[index]}`
}

export const PlanUsagePanel: React.FC = () => {
  const { data, isLoading, isError } = useQuery<PlanUsageResponse>({
    queryKey: ['plan-usage'],
    queryFn: async () => (await apiClient.get('/plan/usage')).data,
    retry: false,
  })

  if (isLoading) {
    return <Card className="p-8 text-center text-xs text-slate-400">در حال بارگذاری اطلاعات پلن...</Card>
  }

  if (isError || !data) {
    return <Card className="p-8 text-center text-xs text-slate-400">دریافت اطلاعات پلن ممکن نشد.</Card>
  }

  const { plan, usage } = data
  const usersPercent =
    plan.max_users && plan.max_users > 0
      ? Math.min(100, Math.round((usage.users / plan.max_users) * 100))
      : 0

  return (
    <div className="space-y-5" dir="rtl">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-500">پلن فعلی</div>
            <div className="text-sm font-black text-slate-900 dark:text-slate-100 mt-1" data-testid="plan-tier">
              {TIER_LABELS[plan.tier] || plan.tier}
            </div>
          </div>
          <ShieldCheck className="h-7 w-7 text-blue-600" />
        </Card>

        <Card className="p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-500">کاربران فعال</div>
            <div className="text-sm font-black text-slate-900 dark:text-slate-100 mt-1" data-testid="plan-users">
              {toPersianDigits(usage.users)} / {plan.max_users === null ? 'نامحدود' : toPersianDigits(plan.max_users)}
            </div>
          </div>
          <Users className="h-7 w-7 text-emerald-600" />
        </Card>

        <Card className="p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-500">شعبه‌ها</div>
            <div className="text-sm font-black text-slate-900 dark:text-slate-100 mt-1">
              {toPersianDigits(usage.branches)}
            </div>
          </div>
          <Building2 className="h-7 w-7 text-amber-600" />
        </Card>

        <Card className="p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-slate-500">حجم فایل‌های پزشکی</div>
            <div className="text-sm font-black text-slate-900 dark:text-slate-100 mt-1">
              {formatBytes(usage.storage_bytes)}
            </div>
          </div>
          <HardDrive className="h-7 w-7 text-purple-600" />
        </Card>
      </div>

      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-black text-slate-900 dark:text-slate-100">مصرف سقف کاربران</div>
          <Badge
            variant={
              plan.license_enforced
                ? plan.license_valid
                  ? 'success'
                  : 'danger'
                : 'neutral'
            }
          >
            {plan.license_enforced
              ? plan.license_valid
                ? 'لایسنس معتبر و فعال'
                : 'لایسنس نامعتبر'
              : 'حالت بدون لایسنس اجباری'}
          </Badge>
        </div>

        <div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                usersPercent >= 100 ? 'bg-rose-500' : usersPercent >= 80 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${plan.max_users ? usersPercent : 100}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              {toPersianDigits(usage.users)} کاربر از{' '}
              {plan.max_users === null ? 'نامحدود' : toPersianDigits(plan.max_users)} کاربر مجاز
            </span>
            <span>
              باقی‌مانده: {plan.remaining_users === null ? 'نامحدود' : toPersianDigits(plan.remaining_users)} کاربر
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center gap-2 rounded-xl border border-slate-100 dark:border-slate-800 p-3">
            <FolderKanban className="h-4 w-4 text-slate-400" />
            <span>تعداد مشتریان: {toPersianDigits(usage.contacts)}</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-100 dark:border-slate-800 p-3">
            <HardDrive className="h-4 w-4 text-slate-400" />
            <span>تعداد فایل‌های ذخیره‌شده: {toPersianDigits(usage.contact_files)}</span>
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <div className="text-xs font-black text-slate-900 dark:text-slate-100">امکانات فعال پلن</div>
        <div className="flex flex-wrap gap-2">
          {plan.features.map((feature) => (
            <Badge key={feature} variant="primary">
              {FEATURE_LABELS[feature] || feature}
            </Badge>
          ))}
        </div>
      </Card>
    </div>
  )
}
