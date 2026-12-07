import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Button, Chip, Tooltip } from '@heroui/react'
import {
  Bars3Icon,
  MagnifyingGlassIcon,
  MoonIcon,
  SunIcon,
  ComputerDesktopIcon,
  PhoneIcon,
  UserCircleIcon,
  ShieldCheckIcon,
  ArrowRightStartOnRectangleIcon,
  Cog6ToothIcon,
} from '@heroicons/react/24/outline'
import { useAuthStore } from '../../stores/authStore'
import {
  useUIStore,
  type OperatorPresence,
  type ThemeMode,
} from '../../stores/uiStore'
import { apiClient } from '../../lib/api/client'
import { fa } from '../../i18n/fa'
import { cn } from '../../lib/utils'
import { CustomColorStudio } from '../settings/CustomColorStudio'
import { IconMorph } from '../uiarc/IconMorph'

const PRESENCE_DOT: Record<OperatorPresence, string> = {
  available: 'bg-emerald-500',
  busy: 'bg-amber-500',
  break: 'bg-sky-500',
  dnd: 'bg-rose-500',
}

const PRESENCE_LABELS: Record<OperatorPresence, string> = {
  available: 'آماده پاسخگویی',
  busy: 'مشغول کار',
  break: 'استراحت',
  dnd: 'مزاحم نشوید',
}

export const Header: React.FC = () => {
  const navigate = useNavigate()
  const { user, logout, hasRole } = useAuthStore()
  const {
    setMobileDrawerOpen,
    theme,
    themeMode,
    setThemeMode,
    setCommandPaletteOpen,
    softphoneOpen,
    setSoftphoneOpen,
    operatorPresence,
    setOperatorPresence,
  } = useUIStore()

  const { data: unreadData } = useQuery<{ unread_count?: number; count?: number }>({
    queryKey: ['notifications-unread-count'],
    queryFn: async () => {
      try {
        const res = await apiClient.get('/notifications/unread-count')
        return res.data
      } catch {
        return { unread_count: 0 }
      }
    },
    refetchInterval: 30000,
    enabled: Boolean(user),
  })
  const unreadCount = unreadData?.unread_count ?? unreadData?.count ?? 0

  const [profileOpen, setProfileOpen] = useState(false)
  const [themeOpen, setThemeOpen] = useState(false)
  const profileRef = useRef<HTMLDivElement>(null)
  const themeRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false)
      }
      if (themeRef.current && !themeRef.current.contains(e.target as Node)) {
        setThemeOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  const handleLogout = () => {
    setProfileOpen(false)
    logout()
    navigate('/login')
  }

  const initials = (user?.name || 'ک').trim().slice(0, 2)
  const rawRole = user?.roles?.[0]
  const roleLabel =
    typeof rawRole === 'string'
      ? rawRole
      : (rawRole as unknown as { name?: string })?.name || 'اپراتور'

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur-xl dark:border-white/[0.06] dark:bg-[#141517]/95">
      {/* Right side: Mobile Drawer trigger + Capsule Search */}
      <div className="flex items-center gap-3">
        <Button
          isIconOnly
          variant="ghost"
          onPress={() => setMobileDrawerOpen(true)}
          aria-label="باز کردن منوی ناوبری"
          className="md:hidden min-h-[40px] min-w-[40px] rounded-full text-slate-600 dark:text-slate-300"
        >
          <Bars3Icon className="h-5 w-5" />
        </Button>

        {/* Minimal Capsule Command Palette Search (Exact Reference Style) */}
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="hidden sm:flex items-center gap-3 px-4 py-2.5 rounded-full border border-slate-200 dark:border-white/[0.06] bg-slate-100/90 dark:bg-[#222427] text-slate-400 hover:border-[#D9FF66]/50 transition-colors w-72 md:w-80 justify-between cursor-pointer"
        >
          <div className="flex items-center gap-2.5 text-xs">
            <MagnifyingGlassIcon className="h-4 w-4 text-slate-400" />
            <span>{fa.common.commandPalette}</span>
          </div>
          <kbd className="px-2 py-0.5 text-[10px] bg-white dark:bg-[#141517] border border-slate-200 dark:border-white/10 rounded-full text-slate-500">
            Ctrl K
          </kbd>
        </button>

        {user?.branch && (
          <Chip size="sm" variant="soft" color="accent" className="hidden xl:inline-flex h-6 text-[11px] font-bold rounded-full">
            {user.branch.name}
          </Chip>
        )}
      </div>

      {/* Left side: Circular Action Buttons (Notifications + SIP Softphone + Theme + Profile) */}
      <div className="flex items-center gap-2.5">
        <Tooltip>
          <Tooltip.Trigger>
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              aria-label="مرکز اعلان‌ها"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/80 dark:border-white/[0.06] bg-slate-100 dark:bg-[#222427] text-slate-600 dark:text-slate-300 hover:border-[#D9FF66]/50 transition-colors cursor-pointer"
            >
              <IconMorph preset="bell" active={unreadCount > 0} size={18} />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -left-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D9FF66] px-1 text-[10px] font-black text-[#141517] shadow-sm">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          </Tooltip.Trigger>
          <Tooltip.Content>مرکز اعلان‌ها و رویدادها</Tooltip.Content>
        </Tooltip>

        <Tooltip>
          <Tooltip.Trigger>
            <button
              type="button"
              onClick={() => setSoftphoneOpen(!softphoneOpen)}
              aria-label="باز کردن کیپد تلفن"
              className={cn(
                'flex h-10 w-10 items-center justify-center rounded-full border transition-all cursor-pointer',
                softphoneOpen
                  ? 'bg-[#D9FF66] border-[#D9FF66] text-[#141517] shadow-[0_0_16px_rgba(217,255,102,0.35)]'
                  : 'border-slate-200/80 dark:border-white/[0.06] bg-slate-100 dark:bg-[#222427] text-slate-600 dark:text-slate-300 hover:border-[#D9FF66]/50'
              )}
            >
              <PhoneIcon className="h-4.5 w-4.5" />
            </button>
          </Tooltip.Trigger>
          <Tooltip.Content>کیپد تلفن نرم‌افزاری (SIP Softphone)</Tooltip.Content>
        </Tooltip>

        {/* Theme & Color Customizer Popover */}
        <div className="relative" ref={themeRef}>
          <button
            type="button"
            onClick={() => {
              setThemeOpen((v) => !v)
              setProfileOpen(false)
            }}
            aria-label="تغییر حالت شب و روز"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/80 dark:border-white/[0.06] bg-slate-100 dark:bg-[#222427] text-slate-600 dark:text-slate-300 hover:border-[#D9FF66]/50 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <SunIcon className="h-4.5 w-4.5 text-[#D9FF66]" />
            ) : (
              <MoonIcon className="h-4.5 w-4.5 text-slate-600" />
            )}
          </button>

          {themeOpen && (
            <div
              dir="rtl"
              className="absolute left-0 mt-2 w-64 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl p-3.5 shadow-2xl space-y-3.5 z-50"
            >
              <div className="space-y-1.5">
                <div className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">
                  حالت روشنایی
                </div>
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {(
                    [
                      { key: 'light', label: 'روشن', icon: <SunIcon className="h-3.5 w-3.5" /> },
                      { key: 'dark', label: 'تیره', icon: <MoonIcon className="h-3.5 w-3.5" /> },
                      {
                        key: 'system',
                        label: 'سیستم',
                        icon: <ComputerDesktopIcon className="h-3.5 w-3.5" />,
                      },
                    ] as Array<{ key: ThemeMode; label: string; icon: React.ReactNode }>
                  ).map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setThemeMode(m.key)}
                      className={cn(
                        'flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-bold transition-all cursor-pointer',
                        themeMode === m.key
                          ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-white shadow-xs'
                          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                      )}
                    >
                      {m.icon}
                      <span>{m.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <CustomColorStudio compact />
              </div>
            </div>
          )}
        </div>

        {/* Luxury Executive Profile Card Popover */}
        <div
          className="relative pr-2 mr-1 border-r border-slate-200 dark:border-slate-800"
          ref={profileRef}
        >
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v)
              setThemeOpen(false)
            }}
            aria-label="منوی حساب کاربری"
            className="flex items-center gap-2.5 rounded-2xl border border-transparent hover:border-slate-200 dark:hover:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 px-2.5 py-1.5 transition-all cursor-pointer"
          >
            <div className="relative">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white text-xs font-extrabold shadow-sm">
                {initials}
              </div>
              <span
                className={cn(
                  'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white dark:ring-slate-900',
                  PRESENCE_DOT[operatorPresence]
                )}
              />
            </div>

            <div className="hidden lg:flex flex-col text-right">
              <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 leading-tight">
                {user?.name || 'کاربر سیستم'}
              </span>
              <span className="text-[10px] font-medium text-slate-400">
                {PRESENCE_LABELS[operatorPresence]}
              </span>
            </div>
          </button>

          {profileOpen && (
            <div
              dir="rtl"
              className="absolute left-0 mt-2.5 w-80 overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-700/80 bg-white/98 dark:bg-slate-900/98 backdrop-blur-2xl shadow-[0_20px_50px_-12px_rgba(15,23,42,0.28)] z-50"
            >
              {/* Top Gradient Identity Header */}
              <div className="bg-gradient-to-l from-slate-900 via-slate-800 to-slate-900 p-4 text-white">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-sm font-black shadow-md">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-extrabold">
                      {user?.name || 'کاربر سیستم'}
                    </div>
                    <div className="truncate text-[11px] text-slate-300">{user?.email}</div>
                    <div className="mt-1 inline-flex items-center rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-bold">
                      نقش: {roleLabel}
                    </div>
                  </div>
                </div>
              </div>

              {/* Presence Quick Selector */}
              <div className="border-b border-slate-100 dark:border-slate-800 px-3.5 py-2.5 space-y-1.5">
                <div className="text-[10px] font-bold text-slate-400">وضعیت حضور اپراتور</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(Object.keys(PRESENCE_LABELS) as OperatorPresence[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setOperatorPresence(key)}
                      className={cn(
                        'flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer',
                        operatorPresence === key
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white ring-1 ring-slate-300 dark:ring-slate-600'
                          : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      )}
                    >
                      <span className={cn('h-2 w-2 rounded-full', PRESENCE_DOT[key])} />
                      <span>{PRESENCE_LABELS[key]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Menu Links */}
              <div className="p-2 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false)
                    navigate('/profile')
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600">
                    <UserCircleIcon className="h-4 w-4" />
                  </div>
                  <div className="text-right">
                    <div>پروفایل، امنیت و رنگ‌بندی</div>
                    <div className="text-[10px] font-normal text-slate-400">
                      ویرایش مشخصات، رمز عبور و نشست‌های فعال
                    </div>
                  </div>
                </button>

                {hasRole('owner') ? (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false)
                      navigate('/settings')
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      <Cog6ToothIcon className="h-4 w-4" />
                    </div>
                    <div className="text-right">
                      <div>تنظیمات سازمانی و سوپرادمین</div>
                      <div className="text-[10px] font-normal text-slate-400">
                        شعب، خطوط VoIP و پیکربندی سامانه
                      </div>
                    </div>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false)
                      navigate('/workspace')
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600">
                      <ShieldCheckIcon className="h-4 w-4" />
                    </div>
                    <div className="text-right">
                      <div>میز کار منشی</div>
                      <div className="text-[10px] font-normal text-slate-400">
                        پاسخگویی زنده و پرونده مشتریان
                      </div>
                    </div>
                  </button>
                )}
              </div>

              {/* Logout Footer */}
              <div className="border-t border-slate-100 dark:border-slate-800 p-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-950/70 py-2.5 text-xs font-extrabold text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                >
                  <ArrowRightStartOnRectangleIcon className="h-4 w-4" />
                  <span>{fa.nav.logout}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
