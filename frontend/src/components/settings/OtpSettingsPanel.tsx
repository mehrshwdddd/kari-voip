import React, { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Switch } from '@heroui/react'
import { Check, Save, ShieldCheck } from 'lucide-react'
import { apiClient } from '../../lib/api/client'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'

interface OtpForm {
  login_enabled: boolean
  otp_ttl_seconds: number
  dev_debug_enabled: boolean
  dev_skip_sms: boolean
}

const DEFAULT_FORM: OtpForm = {
  login_enabled: true,
  otp_ttl_seconds: 120,
  dev_debug_enabled: true,
  dev_skip_sms: true,
}

export const OtpSettingsPanel: React.FC = () => {
  const queryClient = useQueryClient()
  const [form, setForm] = useState<OtpForm>(DEFAULT_FORM)
  const [saved, setSaved] = useState(false)

  const { data, isLoading } = useQuery<Record<string, unknown>>({
    queryKey: ['module-settings', 'otp'],
    queryFn: async () => {
      const res = await apiClient.get('/module-settings/otp')
      return res.data?.data ?? {}
    },
  })

  useEffect(() => {
    if (!data) return
    setForm({
      login_enabled: data.login_enabled !== false,
      otp_ttl_seconds: Number(data.otp_ttl_seconds ?? 120) || 120,
      dev_debug_enabled: data.dev_debug_enabled !== false,
      dev_skip_sms: data.dev_skip_sms !== false,
    })
  }, [data])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.put('/module-settings/otp', { settings: form })
      return res.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['module-settings', 'otp'] })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    },
  })

  return (
    <Card className="p-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            ورود با کد یکبار مصرف (OTP)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            تنظیمات کد ورود پیامکی. گزینه‌های بخش «حالت توسعه» فقط در محیط
            <code dir="ltr" className="font-mono mx-1">local</code>
            یا
            <code dir="ltr" className="font-mono mx-1">testing</code>
            اعمال می‌شوند و در محیط production نادیده گرفته می‌شوند.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="py-8 text-center text-xs text-slate-400">در حال دریافت تنظیمات...</div>
      ) : (
        <>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-2xl border border-slate-100 dark:border-slate-800 px-4 py-3.5">
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  ورود با OTP فعال باشد
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  اگر غیرفعال شود، درخواست کد ورود از صفحه ورود رد می‌شود.
                </div>
              </div>
              <Switch
                size="sm"
                isSelected={form.login_enabled}
                onChange={(checked) => setForm((prev) => ({ ...prev, login_enabled: checked }))}
              >
                <Switch.Content className="cursor-pointer">
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                </Switch.Content>
              </Switch>
            </div>

            <div className="rounded-2xl border border-slate-100 dark:border-slate-800 px-4 py-3.5">
              <Input
                label="مدت اعتبار کد (ثانیه)"
                type="number"
                dir="ltr"
                min={30}
                max={600}
                value={form.otp_ttl_seconds}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    otp_ttl_seconds: Number(e.target.value) || 120,
                  }))
                }
                hint="مقدار مجاز بین ۳۰ تا ۶۰۰ ثانیه است."
              />
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-slate-100 dark:border-slate-800 px-4 py-3.5">
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  نمایش کد تصادفی در پاسخ (حالت توسعه)
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  در localhost کد ساخته‌شده در پاسخ API برگردانده می‌شود و در صفحه ورود نمایش داده می‌شود.
                </div>
              </div>
              <Switch
                size="sm"
                isSelected={form.dev_debug_enabled}
                onChange={(checked) => setForm((prev) => ({ ...prev, dev_debug_enabled: checked }))}
              >
                <Switch.Content className="cursor-pointer">
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                </Switch.Content>
              </Switch>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-slate-100 dark:border-slate-800 px-4 py-3.5">
              <div>
                <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  ارسال نشدن پیامک واقعی در حالت توسعه
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  وقتی فعال است، پیامک ارسال نمی‌شود و کد فقط در پاسخ و لاگ ثبت می‌شود.
                </div>
              </div>
              <Switch
                size="sm"
                isSelected={form.dev_skip_sms}
                onChange={(checked) => setForm((prev) => ({ ...prev, dev_skip_sms: checked }))}
              >
                <Switch.Content className="cursor-pointer">
                  <Switch.Control>
                    <Switch.Thumb />
                  </Switch.Control>
                </Switch.Content>
              </Switch>
            </div>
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
              ذخیره تنظیمات OTP
            </Button>
          </div>
        </>
      )}
    </Card>
  )
}
