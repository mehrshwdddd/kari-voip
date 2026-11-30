import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Avatar, Button, Chip, Dropdown, Tooltip } from '@heroui/react'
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
import { useUIStore, type ThemeMode } from '../../stores/uiStore'
import { fa } from '../../i18n/fa'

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
  } = useUIStore()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initials = (user?.name || 'ک').trim().slice(0, 2)

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/85">
      {/* Right side: Mobile Drawer trigger + Brand / Branch */}
      <div className="flex items-center gap-3">
        <Button
          isIconOnly
          variant="ghost"
          onPress={() => setMobileDrawerOpen(true)}
          aria-label="باز کردن منوی ناوبری"
          className="md:hidden min-h-[44px] min-w-[44px] text-slate-600 dark:text-slate-300"
        >
          <Bars3Icon className="h-6 w-6" />
        </Button>

        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
              {fa.appName}
            </span>
            {user?.branch && (
              <Chip size="sm" variant="soft" color="accent" className="h-5 text-[11px] font-bold">
                {user.branch.name}
              </Chip>
            )}
          </div>
          <span className="text-[11px] text-slate-400 hidden sm:block">
            {fa.appSubtitle}
          </span>
        </div>
      </div>

      {/* Center: Command Palette Trigger */}
      <button
        type="button"
        onClick={() => setCommandPaletteOpen(true)}
        className="hidden sm:flex items-center gap-3 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-800/50 text-slate-400 hover:border-blue-500/40 transition-colors w-72 justify-between cursor-pointer"
      >
        <div className="flex items-center gap-2 text-xs">
          <MagnifyingGlassIcon className="h-4 w-4" />
          <span>{fa.common.commandPalette}</span>
        </div>
        <kbd className="px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-500">
          Ctrl K
        </kbd>
      </button>

      {/* Left side: Softphone Keypad + 3-State Theme Switcher + Interactive Profile Dropdown */}
      <div className="flex items-center gap-2">
        <Tooltip>
          <Tooltip.Trigger>
            <Button
              isIconOnly
              variant={softphoneOpen ? 'primary' : 'secondary'}
              onPress={() => setSoftphoneOpen(!softphoneOpen)}
              aria-label="باز کردن کیپد تلفن"
              className="min-h-[40px] min-w-[40px]"
            >
              <PhoneIcon className="h-5 w-5" />
            </Button>
          </Tooltip.Trigger>
          <Tooltip.Content>کیپد تلفن نرم‌افزاری (SIP Softphone)</Tooltip.Content>
        </Tooltip>

        {/* 3-State Theme Switcher (Light / Dark / System) */}
        <Dropdown>
          <Dropdown.Trigger>
            <Button
              isIconOnly
              variant="ghost"
              aria-label="تغییر حالت شب و روز"
              className="min-h-[40px] min-w-[40px] text-slate-600 dark:text-slate-300"
            >
              {theme === 'dark' ? (
                <SunIcon className="h-5 w-5 text-amber-400" />
              ) : (
                <MoonIcon className="h-5 w-5 text-slate-600" />
              )}
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Popover placement="bottom end">
            <Dropdown.Menu
              aria-label="انتخاب پوسته ظاهری"
              selectionMode="single"
              selectedKeys={new Set([themeMode])}
              onAction={(key) => setThemeMode(String(key) as ThemeMode)}
              dir="rtl"
            >
              <Dropdown.Item id="light" textValue="حالت روز">
                <span className="flex items-center gap-2 text-xs">
                  <SunIcon className="h-4 w-4 text-amber-500" />
                  حالت روز (روشن)
                </span>
              </Dropdown.Item>
              <Dropdown.Item id="dark" textValue="حالت شب">
                <span className="flex items-center gap-2 text-xs">
                  <MoonIcon className="h-4 w-4 text-indigo-400" />
                  حالت شب (تیره)
                </span>
              </Dropdown.Item>
              <Dropdown.Item id="system" textValue="هماهنگ با سیستم">
                <span className="flex items-center gap-2 text-xs">
                  <ComputerDesktopIcon className="h-4 w-4 text-slate-500" />
                  هماهنگ با سیستم
                </span>
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>

        {/* Interactive Profile Dropdown */}
        <div className="pr-2 mr-1 border-r border-slate-200 dark:border-slate-800">
          <Dropdown>
            <Dropdown.Trigger>
              <button
                type="button"
                aria-label="منوی حساب کاربری"
                className="flex items-center gap-2.5 rounded-xl p-1 pr-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Avatar size="sm" color="accent">
                  <Avatar.Fallback className="font-bold text-xs">{initials}</Avatar.Fallback>
                </Avatar>
                <div className="hidden lg:flex flex-col text-right">
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {user?.name || 'کاربر سیستم'}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {user?.roles?.[0] || 'اپراتور'}
                  </span>
                </div>
              </button>
            </Dropdown.Trigger>
            <Dropdown.Popover placement="bottom end">
              <Dropdown.Menu aria-label="عملیات حساب کاربری" dir="rtl">
                <Dropdown.Section>
                  <Dropdown.Item
                    id="profile"
                    textValue="پروفایل"
                    onAction={() => navigate('/profile')}
                  >
                    <span className="flex items-center gap-2 text-xs">
                      <UserCircleIcon className="h-4 w-4 text-blue-600" />
                      پروفایل، امنیت و نشست‌های فعال
                    </span>
                  </Dropdown.Item>
                  {hasRole('owner') ? (
                    <Dropdown.Item
                      id="admin-settings"
                      textValue="تنظیمات سازمانی"
                      onAction={() => navigate('/settings')}
                    >
                      <span className="flex items-center gap-2 text-xs">
                        <Cog6ToothIcon className="h-4 w-4 text-slate-500" />
                        تنظیمات سازمانی و سوپرادمین
                      </span>
                    </Dropdown.Item>
                  ) : (
                    <Dropdown.Item
                      id="workspace"
                      textValue="میز کار منشی"
                      onAction={() => navigate('/workspace')}
                    >
                      <span className="flex items-center gap-2 text-xs">
                        <ShieldCheckIcon className="h-4 w-4 text-emerald-600" />
                        میز کار منشی
                      </span>
                    </Dropdown.Item>
                  )}
                </Dropdown.Section>
                <Dropdown.Section>
                  <Dropdown.Item
                    id="logout"
                    textValue={fa.nav.logout}
                    variant="danger"
                    onAction={handleLogout}
                  >
                    <span className="flex items-center gap-2 text-xs text-rose-600">
                      <ArrowRightStartOnRectangleIcon className="h-4 w-4" />
                      {fa.nav.logout}
                    </span>
                  </Dropdown.Item>
                </Dropdown.Section>
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
        </div>
      </div>
    </header>
  )
}
