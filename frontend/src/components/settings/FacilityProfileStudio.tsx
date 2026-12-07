import React, { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip, Switch } from '@heroui/react'
import { BuildingOffice2Icon, CheckCircleIcon } from '@heroicons/react/24/outline'
import { apiClient } from '../../lib/api/client'
import { notify } from '../../lib/notify'
import { cn } from '../../lib/utils'

interface ProfileDef {
  label: string
  description: string
  modules: Record<string, boolean>
}

const MODULE_LABELS: Record<string, string> = {
  emr_enabled: 'پرونده بالینی سبک (Light EMR)',
  reception_queue_enabled: 'صف پذیرش زنده کلینیک',
  clinical_resources_enabled: 'منابع درمانی (اتاق معاینه، یونیت و دستگاه)',
  beds_and_or_enabled: 'تخت‌های بستری خالی و اتاق عمل (ویژه بیمارستان)',
  packages_enabled: 'پکیج جلسات و طرح‌های ترکیبی',
  multi_branch_enabled: 'مدیریت چندشعبه‌ای',
  ai_receptionist_enabled: 'منشی هوشمند صوتی و پیام‌رسان AI',
  developer_portal_enabled: 'پنل توسعه‌دهنده و وب‌هوک‌های سازمانی',
}

export const FacilityProfileStudio: React.FC = () => {
  const queryClient = useQueryClient()
  const [selectedProfile, setSelectedProfile] = useState('clinic')
  const [modules, setModules] = useState<Record<string, boolean>>({})

  const { data } = useQuery<{
    data: {
      facility_profile: string
      modules: Record<string, boolean>
      available_profiles: Record<string, ProfileDef>
    }
  }>({
    queryKey: ['facility-profile'],
    queryFn: async () => {
      const res = await apiClient.get('/facility/profile')
      return res.data
    },
  })

  useEffect(() => {
    if (data?.data) {
      setSelectedProfile(data.data.facility_profile)
      setModules(data.data.modules || {})
    }
  }, [data])

  const profiles = data?.data?.available_profiles ?? {}

  const handleSelectProfile = (key: string) => {
    setSelectedProfile(key)
    if (profiles[key]?.modules) {
      setModules({ ...profiles[key].modules })
    }
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.put('/facility/profile', {
        facility_profile: selectedProfile,
        enabled_medical_modules: modules,
      })
      return res.data
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['facility-profile'] })
      notify.success(res.message || 'پروفایل مرکز درمانی ذخیره شد')
    },
    onError: () => notify.error('خطا در ذخیره پروفایل مرکز درمانی'),
  })

  return (
    <div className="space-y-5" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BuildingOffice2Icon className="h-5 w-5 text-blue-600" />
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              پروفایل مرکز درمانی و ماژول‌های تخصصی پزشکی
            </h3>
            <p className="text-xs text-slate-500">
              متناسب با نوع مرکز (مطب، کلینیک، درمانگاه یا بیمارستان) قابلیت‌های سیستم را خودکار تنظیم یا شخصی‌سازی کنید.
            </p>
          </div>
        </div>
        <Button variant="primary" size="sm" isDisabled={saveMutation.isPending} onPress={() => saveMutation.mutate()}>
          <CheckCircleIcon className="h-4 w-4" />
          ذخیره پروفایل درمانی
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {Object.entries(profiles).map(([key, def]) => {
          const active = selectedProfile === key
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleSelectProfile(key)}
              className={cn(
                'rounded-2xl border p-4 text-right transition-all cursor-pointer space-y-1.5',
                active
                  ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 ring-2 ring-blue-500/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-900 dark:text-white">{def.label}</span>
                {active && <Chip size="sm" color="accent" variant="soft">فعال</Chip>}
              </div>
              <p className="text-[11px] text-slate-500 leading-5">{def.description}</p>
            </button>
          )
        })}
      </div>

      <Card className="p-4 space-y-3">
        <div className="text-xs font-black text-slate-800 dark:text-slate-200">
          کنترل دقیق ماژول‌های فعال این مرکز
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {Object.entries(MODULE_LABELS).map(([key, label]) => (
            <div
              key={key}
              className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3.5 py-2.5 text-xs"
            >
              <span className="font-bold text-slate-700 dark:text-slate-200">{label}</span>
              <Switch
                size="sm"
                isSelected={Boolean(modules[key])}
                onChange={(val) => setModules((prev) => ({ ...prev, [key]: val }))}
              >
                <Switch.Content className="cursor-pointer">
                  <Switch.Control><Switch.Thumb /></Switch.Control>
                </Switch.Content>
              </Switch>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
