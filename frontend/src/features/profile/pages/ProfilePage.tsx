import React, { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip, Switch } from '@heroui/react'
import {
  UserCircleIcon,
  ShieldCheckIcon,
  DevicePhoneMobileIcon,
  ComputerDesktopIcon,
  KeyIcon,
  CheckCircleIcon,
  TrashIcon,
  SwatchIcon,
  SunIcon,
  MoonIcon,
  PhoneIcon,
} from '@heroicons/react/24/outline'
import { apiClient as api } from '../../../lib/api/client'
import { useAuthStore } from '../../../stores/authStore'
import {
  BRAND_PALETTES,
  useUIStore,
  type OperatorPresence,
  type SidebarMode,
  type ThemeMode,
} from '../../../stores/uiStore'
import { IranianIdentityInput } from '../../../components/vibefarsi/IranianIdentityInput'
import { PersianPasswordInput } from '../../../components/vibefarsi/PersianPasswordInput'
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
    brandPalette,
    setBrandPalette,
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
      setFeedback({ type: 'error', text: 'رمز عبور فعلی اشتباه است یا تکرار رمز مطابقت ندارد.' })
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

  const tabs: Array<{ id: ProfileTab; label: string; desc: string; icon: React.ReactNode }> = [
    {
      id: 'info',
      label: 'مشخصات و داخلی SIP',
      desc: 'اطلاعات هویتی و شماره تماس',
      icon: <UserCircleIcon className="h-5 w-5" />,
    },
    {
      id: 'security',
      label: 'امنیت و رمز عبور',
      desc: 'تغییر رمز با سنجش امنیت',
      icon: <KeyIcon className="h-5 w-5" />,
    },
    {
      id: 'sessions',
      label: 'نشست‌های فعال',
      desc: 'مدیریت دستگاه‌های متصل',
      icon: <ComputerDesktopIcon className="h-5 w-5" />,
    },
    {
      id: 'preferences',
      label: 'شخصی‌سازی ظاهر و رنگ‌بندی',
      desc: 'انتخاب پالت رنگ و حالت منو',
      icon: <SwatchIcon className="h-5 w-5" />,
    },
  ]

  return (
    <div className="space-y-6" dir="rtl">
      {/* Executive Profile Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <div className="h-24 bg-gradient-to-l from-slate-900 via-blue-950 to-slate-900" />
        <div className="px-6 pb-6">
          <div className="-mt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-3xl border-4 border-white dark:border-slate-900 bg-blue-600 text-2xl font-black text-white shadow-lg">
                {(name || 'ک').slice(0, 2)}
              </div>
              <div className="pb-1 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                    {name || 'کاربر سیستم'}
                  </h1>
                  <Chip size="sm" variant="soft" color="accent">
                    {profile?.roles?.[0] || 'اپراتور'}
                  </Chip>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span>{email}</span>
                  {voipExtension && (
                    <span className="inline-flex items-center gap-1 font-bold text-blue-600 dark:text-blue-400">
                      <PhoneIcon className="h-3.5 w-3.5" />
                      داخلی SIP: {voipExtension}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Chip
                size="sm"
                variant="soft"
                color={profile?.two_factor_enabled ? 'success' : 'warning'}
              >
                {profile?.two_factor_enabled ? 'احراز دو مرحله‌ای فعال' : 'احراز دو مرحله‌ای غیرفعال'}
              </Chip>
            </div>
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={cn(
            'rounded-2xl px-4 py-3 text-xs font-bold flex items-center gap-2 border',
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900'
              : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900'
          )}
        >
          <CheckCircleIcon className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 2-Column Executive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Right Navigation Rail */}
        <div className="lg:col-span-4 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id)
                setFeedback(null)
              }}
              className={cn(
                'flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-right transition-all cursor-pointer',
                activeTab === tab.id
                  ? 'border-blue-600 bg-blue-600 text-white shadow-md'
                  : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-blue-500/40'
              )}
            >
              <div
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                  activeTab === tab.id
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-blue-600'
                )}
              >
                {tab.icon}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold">{tab.label}</div>
                <div
                  className={cn(
                    'text-[11px] mt-0.5 truncate',
                    activeTab === tab.id ? 'text-white/80' : 'text-slate-400'
                  )}
                >
                  {tab.desc}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Left Active Content Card */}
        <div className="lg:col-span-8">
          {activeTab === 'info' && (
            <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl">
              <Card.Content className="p-6 space-y-5">
                <h2 className="text-sm font-black text-slate-900 dark:text-white">
                  اطلاعات هویتی و داخلی مرکز تماس
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      نام و نام خانوادگی
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-blue-500"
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
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-left text-slate-900 dark:text-white outline-none focus:border-blue-500"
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
                      placeholder="101"
                      value={voipExtension}
                      onChange={(e) => setVoipExtension(e.target.value.replace(/[^0-9]/g, ''))}
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-left text-slate-900 dark:text-white outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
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

          {activeTab === 'security' && (
            <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl">
              <Card.Content className="p-6 space-y-5">
                <div className="flex items-center gap-2 text-sm font-black text-slate-900 dark:text-white">
                  <ShieldCheckIcon className="h-5 w-5 text-blue-600" />
                  <span>تغییر رمز عبور حساب کاربری</span>
                </div>

                <div className="space-y-4 max-w-lg">
                  <PersianPasswordInput
                    label="رمز عبور فعلی"
                    value={currentPassword}
                    onChange={setCurrentPassword}
                    required
                  />

                  <PersianPasswordInput
                    label="رمز عبور جدید (حداقل ۸ کاراکتر)"
                    value={newPassword}
                    onChange={setNewPassword}
                    showStrength
                    required
                  />

                  <PersianPasswordInput
                    label="تکرار رمز عبور جدید"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    required
                  />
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

          {activeTab === 'sessions' && (
            <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl">
              <Card.Content className="p-6 space-y-4">
                <h2 className="text-sm font-black text-slate-900 dark:text-white">
                  دستگاه‌ها و نشست‌های فعال
                </h2>

                {sessionsLoading ? (
                  <p className="text-xs text-slate-400">در حال بارگذاری نشست‌ها...</p>
                ) : sessions.length === 0 ? (
                  <p className="text-xs text-slate-400">نشست فعالی ثبت نشده است.</p>
                ) : (
                  <div className="space-y-2.5">
                    {sessions.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between rounded-2xl border border-slate-100 dark:border-slate-800 p-3.5 gap-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-blue-600">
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
                              آخرین فعالیت:{' '}
                              {s.last_used_at
                                ? new Date(s.last_used_at).toLocaleString('fa-IR')
                                : 'هم‌اکنون'}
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

          {activeTab === 'preferences' && (
            <Card className="border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl">
              <Card.Content className="p-6 space-y-6">
                <div className="space-y-2.5">
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    پالت رنگ اصلی سیستم
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {BRAND_PALETTES.map((p) => (
                      <button
                        key={p.key}
                        type="button"
                        onClick={() => setBrandPalette(p.key)}
                        className={cn(
                          'flex items-center gap-2.5 rounded-2xl border p-3 text-xs font-bold transition-all cursor-pointer',
                          brandPalette === p.key
                            ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800 shadow-xs'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        )}
                      >
                        <span
                          className="h-5 w-5 rounded-full shrink-0"
                          style={{ backgroundColor: p.hex }}
                        />
                        <span>{p.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    پوسته ظاهری سیستم
                  </span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'light', label: 'روشن', icon: <SunIcon className="h-4 w-4" /> },
                        { id: 'dark', label: 'تیره', icon: <MoonIcon className="h-4 w-4" /> },
                        {
                          id: 'system',
                          label: 'سیستم',
                          icon: <ComputerDesktopIcon className="h-4 w-4" />,
                        },
                      ] as Array<{ id: ThemeMode; label: string; icon: React.ReactNode }>
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setThemeMode(item.id)}
                        className={cn(
                          'flex items-center justify-center gap-2 rounded-2xl border py-3 text-xs font-bold transition-colors cursor-pointer',
                          themeMode === item.id
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        )}
                      >
                        {item.icon}
                        <span>{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    حالت نمایش سایدبار دسکتاپ
                  </span>
                  <div className="grid grid-cols-3 gap-2.5">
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
                          'rounded-2xl border py-2.5 text-xs font-bold transition-colors cursor-pointer',
                          sidebarMode === m.id
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                        )}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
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
                  <Switch size="sm" isSelected={sidebarShowBadges} onChange={setSidebarShowBadges}>
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                  </Switch>
                </div>
              </Card.Content>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
