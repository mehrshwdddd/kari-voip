import React, { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Switch } from '@heroui/react'
import { Cog6ToothIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
import { apiClient } from '../../lib/api/client'
import { ResponsiveOverlay } from '../../design-system/ResponsiveOverlay'

export type SupportedModuleKey =
  | 'billing'
  | 'appointments'
  | 'telephony'
  | 'campaigns'
  | 'messaging'
  | 'portal'
  | 'whitelabel'
  | 'ai'

const MODULE_LABELS: Record<SupportedModuleKey, string> = {
  billing: 'تنظیمات ماژول فاکتور و مالی',
  appointments: 'تنظیمات ماژول نوبت‌دهی و تقویم',
  telephony: 'تنظیمات ماژول تلفن، ضبط و بازگشت تماس',
  campaigns: 'تنظیمات ماژول کمپین‌های صوتی',
  messaging: 'تنظیمات ماژول پیامک و اعلان‌ها',
  portal: 'تنظیمات پورتال مشتریان',
  whitelabel: 'تنظیمات برندینگ و وایت‌لیبل سازمانی',
  ai: 'تنظیمات اتصال هوش مصنوعی (LLM / STT / TTS)',
}

interface ModuleSettingsDrawerProps {
  module: SupportedModuleKey
  buttonLabel?: string
}

/**
 * Reusable Per-Module Settings Button + ResponsiveOverlay (Modal on Desktop / Bottom-Sheet on Mobile).
 * Reads & saves directly to `/api/v1/module-settings/{module}`!
 */
export const ModuleSettingsDrawer: React.FC<ModuleSettingsDrawerProps> = ({
  module,
  buttonLabel = 'تنظیمات این بخش',
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [formState, setFormState] = useState<Record<string, unknown>>({})
  const [savedToast, setSavedToast] = useState(false)
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery<Record<string, unknown>>({
    queryKey: ['module-settings', module],
    queryFn: async () => {
      const res = await apiClient.get(`/module-settings/${module}`)
      return res.data?.data ?? {}
    },
    enabled: isOpen,
  })

  useEffect(() => {
    if (data) setFormState(data)
  }, [data])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.put(`/module-settings/${module}`, {
        settings: formState,
      })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['module-settings', module] })
      setSavedToast(true)
      setTimeout(() => setSavedToast(false), 2500)
    },
  })

  const entries = Object.entries(formState)

  return (
    <>
      <Button size="sm" variant="secondary" onPress={() => setIsOpen(true)}>
        <Cog6ToothIcon className="h-4 w-4" />
        {buttonLabel}
      </Button>

      <ResponsiveOverlay
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={MODULE_LABELS[module]}
        description="تغییرات بلافاصله در سرور کش شده و در تمام عملیات این ماژول اعمال می‌شود."
        size="lg"
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <div>
              {savedToast && (
                <span className="flex items-center gap-1 text-xs font-bold text-emerald-600">
                  <CheckCircleIcon className="h-4 w-4" />
                  ذخیره شد
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onPress={() => setIsOpen(false)}>
                بستن
              </Button>
              <Button
                variant="primary"
                isDisabled={saveMutation.isPending}
                onPress={() => saveMutation.mutate()}
              >
                {saveMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}
              </Button>
            </div>
          </div>
        }
      >
        {isLoading ? (
          <p className="text-xs text-slate-400 py-6 text-center">در حال دریافت تنظیمات ماژول...</p>
        ) : (
          <div className="space-y-4">
            {entries.map(([key, val]) => {
              if (typeof val === 'boolean') {
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between rounded-xl border border-slate-100 dark:border-slate-800 px-3.5 py-3"
                  >
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200 font-mono">
                      {key}
                    </span>
                    <Switch
                      size="sm"
                      isSelected={val}
                      onChange={(checked) => setFormState((prev) => ({ ...prev, [key]: checked }))}
                    >
                      <Switch.Content className="cursor-pointer">
                        <Switch.Control>
                          <Switch.Thumb />
                        </Switch.Control>
                      </Switch.Content>
                    </Switch>
                  </div>
                )
              }

              return (
                <div key={key} className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 font-mono">
                    {key}
                  </label>
                  <input
                    type={typeof val === 'number' ? 'number' : 'text'}
                    value={val === null || val === undefined ? '' : String(val)}
                    onChange={(e) =>
                      setFormState((prev) => ({
                        ...prev,
                        [key]: typeof val === 'number' ? Number(e.target.value) : e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500"
                  />
                </div>
              )
            })}
          </div>
        )}
      </ResponsiveOverlay>
    </>
  )
}
