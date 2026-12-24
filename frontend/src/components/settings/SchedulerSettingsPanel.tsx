import React, { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Switch } from '@heroui/react'
import { Check, Clock, Save } from 'lucide-react'
import { apiClient } from '../../lib/api/client'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { Select } from '../ui/Select'

interface SchedulerTaskDefinition {
  key: string
  title: string
  description: string
}

const TASKS: SchedulerTaskDefinition[] = [
  {
    key: 'appointment_reminders',
    title: 'یادآور نوبت‌ها',
    description: 'ارسال پیامک یادآوری برای نوبت‌های ۲۴ ساعت و ۱ ساعت آینده',
  },
  {
    key: 'scheduled_sms',
    title: 'پیامک‌های زمان‌بندی‌شده',
    description: 'ارسال پیامک‌هایی که زمان ارسال آن‌ها فرا رسیده است',
  },
  {
    key: 'campaign_dispatch',
    title: 'کمپین‌های صوتی',
    description: 'شروع کمپین‌های زمان‌بندی‌شده و تلاش مجدد کمپین‌های در حال اجرا',
  },
  {
    key: 'workflow_delays',
    title: 'ادامه گردش‌کارها',
    description: 'ادامه گردش‌کارهای متوقف‌شده روی گره DELAY',
  },
]

const INTERVAL_OPTIONS = [1, 5, 10, 15, 30, 60]

type SchedulerForm = Record<string, boolean | number>

export const SchedulerSettingsPanel: React.FC = () => {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<SchedulerForm>({})
  const [saved, setSaved] = useState(false)

  const { data, isLoading } = useQuery<Record<string, unknown>>({
    queryKey: ['module-settings', 'scheduler'],
    queryFn: async () => {
      const res = await apiClient.get('/module-settings/scheduler')
      return res.data?.data ?? {}
    },
  })

  useEffect(() => {
    if (!data) return
    const next: SchedulerForm = {}
    TASKS.forEach((task) => {
      next[`${task.key}_enabled`] = data[`${task.key}_enabled`] !== false
      next[`${task.key}_interval`] = Number(data[`${task.key}_interval`] ?? 1) || 1
    })
    setForm(next)
  }, [data])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.put('/module-settings/scheduler', { settings: form })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['module-settings', 'scheduler'] })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    },
  })

  return (
    <Card className="p-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600">
          <Clock className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            زمان‌بندی خودکار تسک‌ها (Scheduler)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            هر تسک را می‌توانید فعال یا غیرفعال کنید و فاصله اجرای آن را بر حسب دقیقه تنظیم کنید.
            تغییرات بلافاصله اعمال می‌شود. برای اجرای تسک‌ها باید سرویس زمان‌بند
            (<code dir="ltr" className="font-mono">php artisan schedule:work</code>) در حال اجرا باشد.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-xs text-slate-400">در حال دریافت تنظیمات...</div>
      ) : (
        <>
          <div className="space-y-3">
            {TASKS.map((task) => {
              const enabled = Boolean(form[`${task.key}_enabled`])
              const interval = Number(form[`${task.key}_interval`] ?? 1)
              return (
                <div
                  key={task.key}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-100 dark:border-slate-800 px-4 py-3.5"
                >
                  <div className="flex items-start gap-3">
                    <Switch
                      size="sm"
                      isSelected={enabled}
                      onChange={(checked) =>
                        setForm((prev) => ({ ...prev, [`${task.key}_enabled`]: checked }))
                      }
                    >
                      <Switch.Content className="cursor-pointer">
                        <Switch.Control>
                          <Switch.Thumb />
                        </Switch.Control>
                      </Switch.Content>
                    </Switch>
                    <div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        {task.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {task.description}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pr-12 sm:pr-0">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      هر
                    </span>
                    <Select
                      dir="ltr"
                      value={interval}
                      disabled={!enabled}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          [`${task.key}_interval`]: Number(e.target.value),
                        }))
                      }
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500 disabled:opacity-50"
                    >
                      {INTERVAL_OPTIONS.map((minutes) => (
                        <option key={minutes} value={minutes}>
                          {minutes}
                        </option>
                      ))}
                    </Select>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      دقیقه
                    </span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div>
              {saved && (
                <span className="flex items-center gap-1 text-xs font-bold text-emerald-600">
                  <Check className="h-4 w-4" />
                  ذخیره شد
                </span>
              )}
            </div>
            <Button
              size="md"
              isLoading={saveMutation.isPending}
              icon={<Save className="h-4 w-4" />}
              onClick={() => saveMutation.mutate()}
            >
              ذخیره تنظیمات زمان‌بندی
            </Button>
          </div>
        </>
      )}
    </Card>
  )
}
