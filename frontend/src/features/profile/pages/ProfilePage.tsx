import React, { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Avatar, Button, Card, Chip, Switch } from '@heroui/react'
import {
  UserCircleIcon,
  ShieldCheckIcon,
  DevicePhoneMobileIcon,
  ComputerDesktopIcon,
  KeyIcon,
  CheckCircleIcon,
  TrashIcon,
  AdjustmentsHorizontalIcon,
  SunIcon,
  MoonIcon,
} from '@heroicons/react/24/outline'
import { apiClient as api } from '../../../lib/api/client'
import { useAuthStore } from '../../../stores/authStore'
import { useUIStore, type OperatorPresence, type SidebarMode, type ThemeMode } from '../../../stores/uiStore'
import { IranianIdentityInput } from '../../../components/vibefarsi/IranianIdentityInput'
import { cn } from '../../../lib/utils'

interface ProfileData {
  id: number
  name: string
  email: string
  phone?: string | null
  voip_extension?: string | null
  presence_status: OperatorPresence
  roles: string[]
  two_factor_enabled: boolean
}

interface ActiveSession {
  id: number
  name: string
  is_current: boolean
  last_used_at: string | null
  created_at: string | null
}

type ProfileTab = 'info' | 'security' | 'sessions' | 'preferences'

export const ProfilePage: React.FC = () => {
  const queryClient = useQueryClient()
  const { user, setAuth, token } = useAuthStore()
  const {
    themeMode,
    setThemeMode,
    sidebarMode,
    setSidebarMode,
    sidebarDensity,
    setSidebarDensity,
    sidebarShowBadges,
    setSidebarShowBadges,
    operatorPresence,
    setOperatorPresence,
  } = useUIStore()

  const [activeTab, setActiveTab] = useState<ProfileTab>('info')
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [voipExtension, setVoipExtension] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const { data: profile } = useQuery<ProfileData>({
    queryKey: ['user-profile'],
    queryFn: async () => {
      const res = await api.get('/profile')
      return res.data.data
    },
  })

  const { data: sessions = [], isLoading: sessionsLoading } = useQuery<ActiveSession[]>({
    queryKey: ['user-sessions'],
    queryFn: async () => {
      const res = await api.get('/profile/sessions')
      return res.data.data ?? []
    },
    enabled: activeTab === 'sessions',
  })

  useEffect(() => {
    if (profile) {
      setName(profile.name || '')
      setEmail(profile.email || '')
      setPhone(profile.phone || '')
      setVoipExtension(profile.voip_extension || '')
      if (profile.presence_status) {
        setOperatorPresence(profile.presence_status)
      }
    }
  }, [profile, setOperatorPresence])

  const updateProfileMutation = useMutation({
    mutationFn: async () => {
      const res = await api.put('/profile', {
        name,
        email,
        phone: phone || null,
        voip_extension: voipExtension || null,
        presence_status: operatorPresence,
      })
      return res.data
    },
    onSuccess: (res) => {
      setFeedback({ type: 'success', text: res.message || 'پروفایل با موفقیت ذخیره شد.' })
      queryClient.invalidateQueries({ queryKey: ['user-profile'] })
      if (user && token) {
        setAuth({ ...user, name, email, phone }, token)
      }
    },
    onError: () => {
      setFeedback({ type: 'error', text: 'خطا در ذخیره اطلاعات پروفایل.' })
    },
  })

  const updatePasswordMutation = useMutation({
    mutationFn: async () => {
      const res = await api.put('/profile/password', {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      })
      return res.data
    },
    onSuccess: (res) => {
      setFeedback({ type: 'success', text: res.message || 'رمز عبور با موفقیت تغییر یافت.' })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    },
    onError: () => {
      setFeedback({ type: 'error', text: 'رمز عبور فعلی اشتباه است یا رمز جدید معتبر نیست.' })
    },
  })

  const revokeSessionMutation = useMutation({
    mutationFn: async (tokenId: number) => {
      await api.delete(`/profile/sessions/${tokenId}`)
    },
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'نشست انتخاب‌شده با موفقیت لغو شد.' })
      queryClient.invalidateQueries({ queryKey: ['user-sessions'] })
    },
  })

  const tabs: Array<{ id: ProfileTab; label: string; icon: React.ReactNode }> = [
    { id: 'info', label: 'اطلاعات کاربری و داخلی SIP', icon: <UserCircleIcon className="h-4 w-4" /> },
    { id: 'security', label: 'امنیت و رمز عبور', icon: <KeyIcon className="h-4 w-4" /> },
    { id: 'sessions', label: 'نشست‌های فعال', icon: <ComputerDesktopIcon className="h-4 w-4" /> },
    { id: 'preferences', label: 'شخصی‌سازی ظاهر و سایدبار', icon: <AdjustmentsHorizontalIcon className="h-4 w-4" /> },
  ]

  return (
    <div className="space-y-6" dir="rtl">
      {/* Profile Hero Header */}
      <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
        <Card.Content className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar size="lg" color="accent">
              <Avatar.Fallback className="text-lg font-black">
                {(name || 'ک').slice(0, 2)}
              </Avatar.Fallback>
            </Avatar>
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-black text-slate-900 dark:text-white">
                  {name || 'کاربر سیستم'}
                </h1>
                <Chip size="sm" variant="soft" color="accent">
                  {profile?.roles?.[0] || user?.roles?.[0] || 'اپراتور'}
                </Chip>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {email} {voipExtension ? `• داخلی SIP: ${voipExtension}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Chip
              size="sm"
              variant="soft"
              color={profile?.two_factor_enabled ? 'success' : 'warning'}
            >
              {profile?.two_factor_enabled ? 'تأیید دو مرحله‌ای فعال' : '2FA غیرفعال'}
            </Chip>
          </div>
        </Card.Content>
      </Card>

      {feedback && (
        <div
          className={cn(
            'rounded-xl px-4 py-3 text-xs font-bold flex items-center gap-2 border',
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
              : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900'
          )}
        >
          <CheckCircleIcon className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Horizontal Scrollable Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id)
              setFeedback(null)
            }}
            className={cn(
              'flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer',
              activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            )}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab 1: Profile Info */}
      {activeTab === 'info' && (
        <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <Card.Content className="p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  نام و نام خانوادگی
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  ایمیل سازمانی
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm text-left text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <IranianIdentityInput
                kind="mobile"
                label="شماره موبایل"
                value={phone}
                onChange={setPhone}
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  شماره داخلی SIP (مرکز تماس)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="مثلاً 101"
                  value={voipExtension}
                  onChange={(e) => setVoipExtension(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm text-left font-mono text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="primary"
                isDisabled={updateProfileMutation.isPending}
                onPress={() => updateProfileMutation.mutate()}
              >
                {updateProfileMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تغییرات پروفایل'}
              </Button>
            </div>
          </Card.Content>
        </Card>
      )}

      {/* Tab 2: Security & Password */}
      {activeTab === 'security' && (
        <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <Card.Content className="p-6 space-y-5 max-w-xl">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
              <ShieldCheckIcon className="h-5 w-5 text-blue-600" />
              <span>تغییر رمز عبور حساب کاربری</span>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  رمز عبور فعلی
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  رمز عبور جدید (حداقل ۸ کاراکتر)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  تکرار رمز عبور جدید
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <Button
              variant="primary"
              isDisabled={updatePasswordMutation.isPending || !currentPassword || !newPassword}
              onPress={() => updatePasswordMutation.mutate()}
            >
              {updatePasswordMutation.isPending ? 'در حال ثبت...' : 'به‌روزرسانی رمز عبور'}
            </Button>
          </Card.Content>
        </Card>
      )}

      {/* Tab 3: Active Sessions */}
      {activeTab === 'sessions' && (
        <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <Card.Content className="p-6 space-y-4">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              دستگاه‌ها و نشست‌های فعال (Sanctum Tokens)
            </h2>

            {sessionsLoading ? (
              <p className="text-xs text-slate-400">در حال بارگذاری نشست‌ها...</p>
            ) : sessions.length === 0 ? (
              <p className="text-xs text-slate-400">نشست فعالی ثبت نشده است.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {sessions.map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-3 gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        <DevicePhoneMobileIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {s.name}
                          </span>
                          {s.is_current && (
                            <Chip size="sm" variant="soft" color="success">
                              نشست فعلی
                            </Chip>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">
                          آخرین فعالیت: {s.last_used_at ? new Date(s.last_used_at).toLocaleString('fa-IR') : 'هم‌اکنون'}
                        </span>
                      </div>
                    </div>

                    {!s.is_current && (
                      <Button
                        size="sm"
                        variant="danger-soft"
                        onPress={() => revokeSessionMutation.mutate(s.id)}
                      >
                        <TrashIcon className="h-4 w-4" />
                        لغو نشست
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card.Content>
        </Card>
      )}

      {/* Tab 4: UI & Sidebar Preferences */}
      {activeTab === 'preferences' && (
        <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <Card.Content className="p-6 space-y-6 max-w-xl">
            <div className="space-y-2">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                پوسته ظاهری سیستم (Dark / Light / System)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'light', label: 'روشن', icon: <SunIcon className="h-4 w-4" /> },
                    { id: 'dark', label: 'تیره', icon: <MoonIcon className="h-4 w-4" /> },
                    { id: 'system', label: 'سیستم', icon: <ComputerDesktopIcon className="h-4 w-4" /> },
                  ] as Array<{ id: ThemeMode; label: string; icon: React.ReactNode }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setThemeMode(item.id)}
                    className={cn(
                      'flex items-center justify-center gap-2 rounded-xl border py-3 text-xs font-bold transition-colors cursor-pointer',
                      themeMode === item.id
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    )}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                حالت نمایش سایدبار دسکتاپ
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'expanded', label: 'باز کامل' },
                    { id: 'compact', label: 'آیکونی فشرده' },
                    { id: 'hover', label: 'بازشو هوشمند' },
                  ] as Array<{ id: SidebarMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSidebarMode(m.id)}
                    className={cn(
                      'rounded-xl border py-2.5 text-xs font-bold transition-colors cursor-pointer',
                      sidebarMode === m.id
                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                چیدمان فشرده منوهای سایدبار
              </span>
              <Switch
                size="sm"
                isSelected={sidebarDensity === 'compact'}
                onChange={(v) => setSidebarDensity(v ? 'compact' : 'comfortable')}
              >
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
              </Switch>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                نمایش نشانگرهای زنده (AI / زنده)
              </span>
              <Switch
                size="sm"
                isSelected={sidebarShowBadges}
                onChange={setSidebarShowBadges}
              >
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
              </Switch>
            </div>
          </Card.Content>
        </Card>
      )}
    </div>
  )
}
