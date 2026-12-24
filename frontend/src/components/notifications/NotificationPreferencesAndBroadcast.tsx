import React, { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip, Switch } from '@heroui/react'
import { MegaphoneIcon, MoonIcon, PaperAirplaneIcon } from '@heroicons/react/24/outline'
import { apiClient } from '../../lib/api/client'
import { notify } from '../../lib/notify'
import { Select } from '../ui/Select'

const CATEGORIES = [
  { key: 'tasks', label: 'وظایف و پیگیری‌ها' },
  { key: 'appointments', label: 'نوبت‌دهی و پذیرش' },
  { key: 'calls', label: 'تماس‌های از دست رفته و VoIP' },
  { key: 'billing', label: 'فاکتورها و پرداخت‌ها' },
  { key: 'workflows', label: 'گردش کار هوشمند' },
  { key: 'broadcast', label: 'اطلاعیه‌های همگانی مدیریت' },
]

export const NotificationPreferencesAndBroadcast: React.FC = () => {
  const queryClient = useQueryClient()
  const [quietEnabled, setQuietEnabled] = useState(false)
  const [quietStart, setQuietStart] = useState('22:00')
  const [quietEnd, setQuietEnd] = useState('08:00')
  const [allowUrgent, setAllowUrgent] = useState(true)
  const [prefs, setPrefs] = useState<
    Record<string, { channel_in_app: boolean; channel_sound: boolean; channel_sms: boolean; channel_email: boolean }>
  >({})

  // Broadcast form
  const [bTitle, setBTitle] = useState('')
  const [bBody, setBBody] = useState('')
  const [bPriority, setBPriority] = useState<'normal' | 'high' | 'urgent'>('normal')
  const [bTargetType, setBTargetType] = useState<'all' | 'roles'>('all')
  const [bSendSms, setBSendSms] = useState(false)

  const { data: prefData } = useQuery<{
    preferences: Record<string, any>
    quiet_hours: {
      quiet_hours_enabled: boolean
      quiet_hours_start: string
      quiet_hours_end: string
      allow_urgent_during_quiet: boolean
    }
  }>({
    queryKey: ['notification-v4-prefs'],
    queryFn: async () => {
      const res = await apiClient.get('/notifications/preferences')
      return res.data
    },
  })

  const { data: broadcastsData } = useQuery<{
    data: Array<{ id: number; title: string; body: string; priority: string; recipients_count: number; sent_at: string }>
  }>({
    queryKey: ['notification-v4-broadcasts'],
    queryFn: async () => {
      const res = await apiClient.get('/notifications/broadcasts')
      return res.data
    },
  })

  useEffect(() => {
    if (prefData?.quiet_hours) {
      setQuietEnabled(Boolean(prefData.quiet_hours.quiet_hours_enabled))
      setQuietStart(prefData.quiet_hours.quiet_hours_start || '22:00')
      setQuietEnd(prefData.quiet_hours.quiet_hours_end || '08:00')
      setAllowUrgent(Boolean(prefData.quiet_hours.allow_urgent_during_quiet))
    }
    if (prefData?.preferences) {
      const map: Record<string, any> = {}
      for (const cat of CATEGORIES) {
        const existing = prefData.preferences[cat.key]
        map[cat.key] = {
          channel_in_app: existing ? Boolean(existing.channel_in_app) : true,
          channel_sound: existing ? Boolean(existing.channel_sound) : true,
          channel_sms: existing ? Boolean(existing.channel_sms) : false,
          channel_email: existing ? Boolean(existing.channel_email) : false,
        }
      }
      setPrefs(map)
    }
  }, [prefData])

  const savePrefsMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.put('/notifications/preferences', {
        preferences: CATEGORIES.map((c) => ({
          category: c.key,
          ...(prefs[c.key] || { channel_in_app: true, channel_sound: true, channel_sms: false, channel_email: false }),
        })),
        quiet_hours: {
          quiet_hours_enabled: quietEnabled,
          quiet_hours_start: quietStart,
          quiet_hours_end: quietEnd,
          allow_urgent_during_quiet: allowUrgent,
        },
      })
      return res.data
    },
    onSuccess: (res) => notify.success(res.message || 'تنظیمات اعلان‌ها ذخیره شد'),
  })

  const sendBroadcastMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/notifications/broadcasts', {
        title: bTitle,
        body: bBody,
        priority: bPriority,
        severity: bPriority === 'urgent' ? 'danger' : 'info',
        target_type: bTargetType,
        channels: bSendSms ? ['in_app', 'sms'] : ['in_app'],
      })
      return res.data
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['notification-v4-broadcasts'] })
      setBTitle('')
      setBBody('')
      notify.success(res.message || 'اطلاعیه همگانی ارسال شد')
    },
  })

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5" dir="rtl">
      {/* Quiet Hours & Channel Matrix */}
      <Card className="lg:col-span-7 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MoonIcon className="h-5 w-5 text-indigo-600" />
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                ساعات سکوت هوشمند (Quiet Hours) و ماتریس کانال‌ها
              </h3>
              <p className="text-[11px] text-slate-500">
                در ساعات استراحت پیامک‌های عادی متوقف می‌شوند اما اعلان‌های بحرانی (Urgent) عبور می‌کنند
              </p>
            </div>
          </div>
          <Button size="sm" variant="primary" isDisabled={savePrefsMutation.isPending} onPress={() => savePrefsMutation.mutate()}>
            ذخیره تنظیمات
          </Button>
        </div>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Switch size="sm" isSelected={quietEnabled} onChange={setQuietEnabled}>
                <Switch.Content className="cursor-pointer">
                  <Switch.Control><Switch.Thumb /></Switch.Control>
                </Switch.Content>
              </Switch>
              <span>فعال‌سازی ساعات سکوت</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span>از</span>
              <input
                type="time"
                value={quietStart}
                onChange={(e) => setQuietStart(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs"
              />
              <span>تا</span>
              <input
                type="time"
                value={quietEnd}
                onChange={(e) => setQuietEnd(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-xs"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            <Switch size="sm" isSelected={allowUrgent} onChange={setAllowUrgent}>
              <Switch.Content className="cursor-pointer">
                <Switch.Control><Switch.Thumb /></Switch.Control>
              </Switch.Content>
            </Switch>
            <span>اجازه عبور پیامک‌های با اولویت بحرانی (Urgent) در ساعات سکوت</span>
          </div>
        </div>

        <div className="space-y-2">
          {CATEGORIES.map((cat) => {
            const row = prefs[cat.key] || { channel_in_app: true, channel_sound: true, channel_sms: false, channel_email: false }
            return (
              <div
                key={cat.key}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs"
              >
                <span className="font-bold text-slate-800 dark:text-slate-200">{cat.label}</span>
                <div className="flex items-center gap-3 text-[11px]">
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={row.channel_in_app}
                      onChange={(e) =>
                        setPrefs((p) => ({ ...p, [cat.key]: { ...row, channel_in_app: e.target.checked } }))
                      }
                    />
                    <span>درون‌برنامه</span>
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={row.channel_sms}
                      onChange={(e) =>
                        setPrefs((p) => ({ ...p, [cat.key]: { ...row, channel_sms: e.target.checked } }))
                      }
                    />
                    <span>پیامک</span>
                  </label>
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={row.channel_email}
                      onChange={(e) =>
                        setPrefs((p) => ({ ...p, [cat.key]: { ...row, channel_email: e.target.checked } }))
                      }
                    />
                    <span>ایمیل</span>
                  </label>
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {/* Management Broadcast Studio */}
      <Card className="lg:col-span-5 p-5 space-y-4">
        <div className="flex items-center gap-2">
          <MegaphoneIcon className="h-5 w-5 text-rose-500" />
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              ارسال اطلاعیه همگانی سازمانی (Broadcast)
            </h3>
            <p className="text-[11px] text-slate-500">ارسال بخشنامه فوری به کل پرسنل یا نقش‌های منتخب</p>
          </div>
        </div>

        <div className="space-y-3">
          <input
            value={bTitle}
            onChange={(e) => setBTitle(e.target.value)}
            placeholder="عنوان اطلاعیه همگانی..."
            className="w-full h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs"
          />
          <textarea
            rows={3}
            value={bBody}
            onChange={(e) => setBBody(e.target.value)}
            placeholder="متن پیام بخشنامه یا اطلاعیه مدیریتی..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs"
          />
          <div className="grid grid-cols-2 gap-2">
            <Select
              value={bPriority}
              onChange={(e) => setBPriority(e.target.value as any)}
              className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-bold"
            >
              <option value="normal">اولویت عادی</option>
              <option value="high">اولویت بالا</option>
              <option value="urgent">بحرانی (عبور از ساعات سکوت)</option>
            </Select>
            <Select
              value={bTargetType}
              onChange={(e) => setBTargetType(e.target.value as any)}
              className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-bold"
            >
              <option value="all">همه کاربران سازمان</option>
              <option value="roles">نقش‌های منتخب</option>
            </Select>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Switch size="sm" isSelected={bSendSms} onChange={setBSendSms}>
              <Switch.Content className="cursor-pointer">
                <Switch.Control><Switch.Thumb /></Switch.Control>
              </Switch.Content>
            </Switch>
            <span>ارسال همزمان از طریق کانال پیامک</span>
          </div>
          <Button
            variant="primary"
            className="w-full"
            isDisabled={!bTitle.trim() || !bBody.trim() || sendBroadcastMutation.isPending}
            onPress={() => sendBroadcastMutation.mutate()}
          >
            <PaperAirplaneIcon className="h-4 w-4" />
            ارسال اطلاعیه همگانی
          </Button>
        </div>

        <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800 max-h-48 overflow-y-auto">
          {(broadcastsData?.data ?? []).map((b) => (
            <div key={b.id} className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-slate-900 dark:text-white truncate">{b.title}</span>
                <Chip size="sm" variant="soft" color="accent">{b.recipients_count} گیرنده</Chip>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{b.body}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
