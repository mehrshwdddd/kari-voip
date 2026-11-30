import React, { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Button, Chip, Drawer, Popover, Switch, Tooltip } from '@heroui/react'
import {
  Squares2X2Icon,
  PhoneIcon,
  PhoneArrowDownLeftIcon,
  MegaphoneIcon,
  UsersIcon,
  CalendarDaysIcon,
  DocumentTextIcon,
  ChatBubbleLeftRightIcon,
  CpuChipIcon,
  ChartBarIcon,
  BuildingOffice2Icon,
  ShieldCheckIcon,
  Cog6ToothIcon,
  CodeBracketIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  StarIcon,
  AdjustmentsHorizontalIcon,
  TvIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline'
import {
  Squares2X2Icon as Squares2X2Solid,
  PhoneIcon as PhoneSolid,
  PhoneArrowDownLeftIcon as PhoneArrowDownLeftSolid,
  MegaphoneIcon as MegaphoneSolid,
  UsersIcon as UsersSolid,
  CalendarDaysIcon as CalendarDaysSolid,
  DocumentTextIcon as DocumentTextSolid,
  ChatBubbleLeftRightIcon as ChatBubbleLeftRightSolid,
  CpuChipIcon as CpuChipSolid,
  ChartBarIcon as ChartBarSolid,
  BuildingOffice2Icon as BuildingOffice2Solid,
  ShieldCheckIcon as ShieldCheckSolid,
  Cog6ToothIcon as Cog6ToothSolid,
  CodeBracketIcon as CodeBracketSolid,
  StarIcon as StarSolid,
  TvIcon as TvSolid,
} from '@heroicons/react/24/solid'
import { useUIStore, type OperatorPresence, type SidebarMode } from '../../stores/uiStore'
import { useAuthStore } from '../../stores/authStore'
import { fa } from '../../i18n/fa'
import { cn } from '../../lib/utils'

interface NavItemConfig {
  label: string
  path: string
  icon: React.ReactNode
  activeIcon: React.ReactNode
  adminOnly?: boolean
  badge?: string
  group: 'live' | 'crm' | 'automation' | 'admin'
}

const PRESENCE_OPTIONS: Array<{ key: OperatorPresence; label: string; dot: string }> = [
  { key: 'available', label: 'آماده پاسخگویی', dot: 'bg-emerald-500' },
  { key: 'busy', label: 'مشغول کار اداری', dot: 'bg-amber-500' },
  { key: 'break', label: 'در حال استراحت', dot: 'bg-sky-500' },
  { key: 'dnd', label: 'مزاحم نشوید (DND)', dot: 'bg-rose-500' },
]

export const Sidebar: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, hasRole } = useAuthStore()
  const {
    sidebarMode,
    setSidebarMode,
    sidebarDensity,
    setSidebarDensity,
    sidebarShowBadges,
    setSidebarShowBadges,
    pinnedRoutes,
    togglePinnedRoute,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    operatorPresence,
    setOperatorPresence,
  } = useUIStore()

  const [hovered, setHovered] = useState(false)
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})

  const isCompact = sidebarMode === 'compact' || (sidebarMode === 'hover' && !hovered)

  const navItems: NavItemConfig[] = [
    {
      label: fa.nav.dashboard,
      path: '/dashboard',
      icon: <Squares2X2Icon className="h-5 w-5" />,
      activeIcon: <Squares2X2Solid className="h-5 w-5" />,
      group: 'live',
    },
    {
      label: fa.nav.workspace,
      path: '/workspace',
      icon: <PhoneIcon className="h-5 w-5" />,
      activeIcon: <PhoneSolid className="h-5 w-5" />,
      badge: 'زنده',
      group: 'live',
    },
    {
      label: fa.nav.calls,
      path: '/calls',
      icon: <PhoneArrowDownLeftIcon className="h-5 w-5" />,
      activeIcon: <PhoneArrowDownLeftSolid className="h-5 w-5" />,
      group: 'live',
    },
    {
      label: 'مانیتور دیواری (TV)',
      path: '/wallboard',
      icon: <TvIcon className="h-5 w-5" />,
      activeIcon: <TvSolid className="h-5 w-5" />,
      group: 'live',
    },
    {
      label: fa.nav.contacts,
      path: '/contacts',
      icon: <UsersIcon className="h-5 w-5" />,
      activeIcon: <UsersSolid className="h-5 w-5" />,
      group: 'crm',
    },
    {
      label: fa.nav.appointments,
      path: '/appointments',
      icon: <CalendarDaysIcon className="h-5 w-5" />,
      activeIcon: <CalendarDaysSolid className="h-5 w-5" />,
      group: 'crm',
    },
    {
      label: fa.nav.invoices,
      path: '/invoices',
      icon: <DocumentTextIcon className="h-5 w-5" />,
      activeIcon: <DocumentTextSolid className="h-5 w-5" />,
      group: 'crm',
    },
    {
      label: fa.nav.campaigns,
      path: '/campaigns',
      icon: <MegaphoneIcon className="h-5 w-5" />,
      activeIcon: <MegaphoneSolid className="h-5 w-5" />,
      group: 'automation',
    },
    {
      label: fa.nav.aiReceptionist,
      path: '/ai-receptionist',
      icon: <CpuChipIcon className="h-5 w-5" />,
      activeIcon: <CpuChipSolid className="h-5 w-5" />,
      badge: 'AI',
      group: 'automation',
    },
    {
      label: fa.nav.messaging,
      path: '/messaging',
      icon: <ChatBubbleLeftRightIcon className="h-5 w-5" />,
      activeIcon: <ChatBubbleLeftRightSolid className="h-5 w-5" />,
      group: 'automation',
    },
    {
      label: fa.nav.reports,
      path: '/reports',
      icon: <ChartBarIcon className="h-5 w-5" />,
      activeIcon: <ChartBarSolid className="h-5 w-5" />,
      group: 'admin',
    },
    {
      label: fa.nav.branches,
      path: '/branches',
      icon: <BuildingOffice2Icon className="h-5 w-5" />,
      activeIcon: <BuildingOffice2Solid className="h-5 w-5" />,
      group: 'admin',
    },
    {
      label: fa.nav.users,
      path: '/users',
      icon: <ShieldCheckIcon className="h-5 w-5" />,
      activeIcon: <ShieldCheckSolid className="h-5 w-5" />,
      adminOnly: true,
      group: 'admin',
    },
    {
      label: fa.nav.settings,
      path: '/settings',
      icon: <Cog6ToothIcon className="h-5 w-5" />,
      activeIcon: <Cog6ToothSolid className="h-5 w-5" />,
      adminOnly: true,
      group: 'admin',
    },
    {
      label: fa.nav.developer,
      path: '/developer',
      icon: <CodeBracketIcon className="h-5 w-5" />,
      activeIcon: <CodeBracketSolid className="h-5 w-5" />,
      adminOnly: true,
      group: 'admin',
    },
  ]

  const visibleItems = navItems.filter((item) => !item.adminOnly || hasRole('owner'))
  const pinnedItems = visibleItems.filter((item) => pinnedRoutes.includes(item.path))

  const groups: Array<{ key: NavItemConfig['group']; title: string }> = [
    { key: 'live', title: 'عملیات زنده مرکز تماس' },
    { key: 'crm', title: 'مشتریان، نوبت و مالی' },
    { key: 'automation', title: 'هوش مصنوعی و اتوماسیون' },
    { key: 'admin', title: 'گزارش‌گیری و مدیریت' },
  ]

  const activePresence =
    PRESENCE_OPTIONS.find((p) => p.key === operatorPresence) || PRESENCE_OPTIONS[0]

  const renderNavLink = (item: NavItemConfig, compactView: boolean, isPinnedSection = false) => {
    const isActive =
      location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
    const isPinned = pinnedRoutes.includes(item.path)

    const linkContent = (
      <div className="group relative flex items-center">
        <NavLink
          to={item.path}
          onClick={() => setMobileDrawerOpen(false)}
          className={cn(
            'flex flex-1 items-center gap-3 rounded-xl font-semibold transition-all duration-150',
            sidebarDensity === 'compact' ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-[13px]',
            compactView && 'justify-center px-2',
            isActive
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25'
              : 'text-slate-600 hover:bg-slate-100/90 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
          )}
        >
          <span className="shrink-0">{isActive ? item.activeIcon : item.icon}</span>
          {!compactView && (
            <>
              <span className="flex-1 truncate">{item.label}</span>
              {sidebarShowBadges && item.badge && (
                <Chip
                  size="sm"
                  variant={isActive ? 'primary' : 'soft'}
                  color={isActive ? 'default' : item.badge === 'AI' ? 'accent' : 'success'}
                  className={cn(
                    'h-5 text-[10px] font-bold px-1.5',
                    isActive && 'bg-white/20 text-white'
                  )}
                >
                  {item.badge}
                </Chip>
              )}
            </>
          )}
        </NavLink>

        {!compactView && !isPinnedSection && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              togglePinnedRoute(item.path)
            }}
            title={isPinned ? 'حذف از دسترسی سریع' : 'سنجاق به دسترسی سریع'}
            className={cn(
              'absolute left-2 rounded-lg p-1 transition-opacity',
              isPinned
                ? 'opacity-100 text-amber-400'
                : 'opacity-0 group-hover:opacity-100 text-slate-400 hover:text-amber-500'
            )}
          >
            {isPinned ? (
              <StarSolid className="h-3.5 w-3.5" />
            ) : (
              <StarIcon className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>
    )

    if (compactView) {
      return (
        <Tooltip key={`${isPinnedSection ? 'pin-' : ''}${item.path}`}>
          <Tooltip.Trigger>{linkContent}</Tooltip.Trigger>
          <Tooltip.Content placement="left">{item.label}</Tooltip.Content>
        </Tooltip>
      )
    }

    return (
      <React.Fragment key={`${isPinnedSection ? 'pin-' : ''}${item.path}`}>
        {linkContent}
      </React.Fragment>
    )
  }

  const renderSidebarBody = (compactView: boolean) => (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900" dir="rtl">
      {/* Brand + Sidebar Customization Popover */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-3.5 dark:border-slate-800">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2.5 overflow-hidden text-right cursor-pointer"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/25">
            <PhoneSolid className="h-5 w-5" />
          </div>
          {!compactView && (
            <div className="flex flex-col">
              <span className="text-sm font-black tracking-tight text-slate-900 dark:text-white">
                {fa.appName}
              </span>
              <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                نسخه سازمانی ۲.۰
              </span>
            </div>
          )}
        </button>

        {!compactView && (
          <Popover>
            <Popover.Trigger>
              <Button
                isIconOnly
                size="sm"
                variant="ghost"
                aria-label="تنظیمات شخصی‌سازی سایدبار"
                className="text-slate-500 dark:text-slate-400"
              >
                <AdjustmentsHorizontalIcon className="h-4 w-4" />
              </Button>
            </Popover.Trigger>
            <Popover.Content placement="bottom start">
              <Popover.Dialog
                className="w-64 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none"
                dir="rtl"
              >
                <div className="w-full space-y-4">
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                    تنظیمات شخصی‌سازی سایدبار
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-medium text-slate-500">
                      حالت نمایش دسکتاپ
                    </span>
                    <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                      {(
                        [
                          { id: 'expanded', label: 'کامل' },
                          { id: 'compact', label: 'آیکونی' },
                          { id: 'hover', label: 'هوشمند' },
                        ] as Array<{ id: SidebarMode; label: string }>
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSidebarMode(m.id)}
                          className={cn(
                            'rounded-lg py-1.5 text-[11px] font-bold transition-colors',
                            sidebarMode === m.id
                              ? 'bg-white text-blue-600 shadow-xs dark:bg-slate-700 dark:text-white'
                              : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                          )}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-700 dark:text-slate-300">
                      حالت فشرده آیتم‌ها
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
                    <span className="text-xs text-slate-700 dark:text-slate-300">
                      نمایش نشانگرهای زنده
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
                </div>
              </Popover.Dialog>
            </Popover.Content>
          </Popover>
        )}
      </div>

      {/* Navigation Area */}
      <nav className="flex-1 space-y-4 overflow-y-auto px-3 py-3">
        {/* Pinned Favorites */}
        {!compactView && pinnedItems.length > 0 && (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 px-2 text-[10px] font-extrabold text-amber-600 dark:text-amber-400">
              <StarSolid className="h-3 w-3" />
              <span>دسترسی سریع من</span>
            </div>
            <div className="space-y-1">
              {pinnedItems.map((item) => renderNavLink(item, false, true))}
            </div>
          </div>
        )}

        {/* Collapsible Grouped Navigation */}
        {groups.map((group) => {
          const groupItems = visibleItems.filter((i) => i.group === group.key)
          if (groupItems.length === 0) return null
          const isGroupCollapsed = Boolean(collapsedGroups[group.key])

          return (
            <div key={group.key} className="space-y-1">
              {!compactView && (
                <button
                  type="button"
                  onClick={() =>
                    setCollapsedGroups((prev) => ({ ...prev, [group.key]: !prev[group.key] }))
                  }
                  className="flex w-full items-center justify-between px-2 py-1 text-[10px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <span>{group.title}</span>
                  <ChevronDownIcon
                    className={cn(
                      'h-3.5 w-3.5 transition-transform duration-150',
                      isGroupCollapsed && 'rotate-90'
                    )}
                  />
                </button>
              )}

              {(!isGroupCollapsed || compactView) && (
                <div className="space-y-1">
                  {groupItems.map((item) => renderNavLink(item, compactView))}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      {/* Bottom Operator Presence + Profile Card + Collapse Trigger */}
      <div className="shrink-0 space-y-2 border-t border-slate-100 p-3 dark:border-slate-800">
        {!compactView && (
          <Popover>
            <Popover.Trigger>
              <button
                type="button"
                className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2 text-xs transition-colors hover:border-blue-500/40 dark:border-slate-800 dark:bg-slate-800/50"
              >
                <div className="flex items-center gap-2">
                  <span className={cn('h-2.5 w-2.5 rounded-full', activePresence.dot)} />
                  <span className="font-bold text-slate-700 dark:text-slate-200">
                    {activePresence.label}
                  </span>
                </div>
                <ChevronDownIcon className="h-3.5 w-3.5 text-slate-400" />
              </button>
            </Popover.Trigger>
            <Popover.Content placement="top start">
              <Popover.Dialog
                className="w-56 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none"
                dir="rtl"
              >
                <div className="w-full space-y-1">
                  {PRESENCE_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setOperatorPresence(opt.key)}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors',
                        operatorPresence === opt.key
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300 font-bold'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      )}
                    >
                      <span className={cn('h-2.5 w-2.5 rounded-full', opt.dot)} />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </Popover.Dialog>
            </Popover.Content>
          </Popover>
        )}

        <div className="flex items-center justify-between gap-2">
          {!compactView && (
            <button
              type="button"
              onClick={() => {
                setMobileDrawerOpen(false)
                navigate('/profile')
              }}
              className="flex flex-1 items-center gap-2 rounded-xl px-2 py-1.5 text-right hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors min-w-0"
            >
              <UserCircleIcon className="h-7 w-7 shrink-0 text-blue-600" />
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">
                  {user?.name || 'کاربر سیستم'}
                </div>
                <div className="truncate text-[10px] text-slate-400">
                  مشاهده پروفایل و امنیت
                </div>
              </div>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSidebarMode(sidebarMode === 'compact' ? 'expanded' : 'compact')}
            title={compactView ? 'باز کردن سایدبار' : 'بستن سایدبار'}
            className="hidden md:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
          >
            {compactView ? (
              <ChevronLeftIcon className="h-4 w-4" />
            ) : (
              <ChevronRightIcon className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Interactive Sidebar */}
      <aside
        onMouseEnter={() => sidebarMode === 'hover' && setHovered(true)}
        onMouseLeave={() => sidebarMode === 'hover' && setHovered(false)}
        className={cn(
          'sticky top-0 z-40 hidden md:flex flex-col h-[100dvh] border-l border-slate-200/80 dark:border-slate-800 transition-all duration-200',
          isCompact ? 'w-[76px]' : 'w-68'
        )}
      >
        {renderSidebarBody(isCompact)}
      </aside>

      {/* Mobile RTL Slide-Over Drawer */}
      <Drawer.Backdrop
        isOpen={mobileDrawerOpen}
        onOpenChange={setMobileDrawerOpen}
        isDismissable
        variant="blur"
      >
        <Drawer.Content
          placement="right"
          className="max-w-[82vw] w-72 bg-white dark:bg-slate-900 p-0"
        >
          <Drawer.Dialog className="h-full p-0 outline-none">
            <Drawer.Body className="h-full p-0">{renderSidebarBody(false)}</Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </>
  )
}
