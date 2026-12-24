import React, { useEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Chip, Drawer, Switch, Tooltip } from '@heroui/react'
import {
  Squares2X2Icon,
  PhoneIcon,
  PhoneArrowDownLeftIcon,
  MegaphoneIcon,
  UsersIcon,
  CalendarDaysIcon,
  DocumentTextIcon,
  ChatBubbleLeftRightIcon,
  InboxIcon,
  CpuChipIcon,
  ChartBarIcon,
  BuildingOffice2Icon,
  ShieldCheckIcon,
  Cog6ToothIcon,
  CodeBracketIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  AdjustmentsHorizontalIcon,
  TvIcon,
  SwatchIcon,
  XMarkIcon,
  ClipboardDocumentCheckIcon,
  BoltIcon,
  BellAlertIcon,
  BookOpenIcon,
  FunnelIcon,
  SparklesIcon,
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
  InboxIcon as InboxSolid,
  CpuChipIcon as CpuChipSolid,
  ChartBarIcon as ChartBarSolid,
  BuildingOffice2Icon as BuildingOffice2Solid,
  ShieldCheckIcon as ShieldCheckSolid,
  Cog6ToothIcon as Cog6ToothSolid,
  CodeBracketIcon as CodeBracketSolid,
  TvIcon as TvSolid,
  ClipboardDocumentCheckIcon as ClipboardDocumentCheckSolid,
  BoltIcon as BoltSolid,
  BellAlertIcon as BellAlertSolid,
  BookOpenIcon as BookOpenSolid,
  FunnelIcon as FunnelSolid,
  SparklesIcon as SparklesSolid,
} from '@heroicons/react/24/solid'
import {
  useUIStore,
  type OperatorPresence,
  type SidebarMode,
} from '../../stores/uiStore'
import { useAuthStore } from '../../stores/authStore'
import { fa } from '../../i18n/fa'
import { cn } from '../../lib/utils'
import { CustomColorStudio } from '../settings/CustomColorStudio'

interface NavItemConfig {
  label: string
  path: string
  icon: React.ReactNode
  activeIcon: React.ReactNode
  adminOnly?: boolean
  devAllowed?: boolean
  badge?: string
  group: 'main' | 'automation' | 'admin'
}

const PRESENCE_OPTIONS: Array<{ key: OperatorPresence; label: string; dot: string }> = [
  { key: 'available', label: 'آنلاین', dot: 'bg-emerald-500' },
  { key: 'busy', label: 'مشغول', dot: 'bg-amber-500' },
  { key: 'break', label: 'استراحت', dot: 'bg-sky-500' },
  { key: 'dnd', label: 'مزاحم نشوید', dot: 'bg-rose-500' },
]

export const Sidebar: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { hasRole } = useAuthStore()
  const {
    sidebarMode,
    setSidebarMode,
    sidebarDensity,
    setSidebarDensity,
    sidebarShowBadges,
    setSidebarShowBadges,
    mobileDrawerOpen,
    setMobileDrawerOpen,
    operatorPresence,
    setOperatorPresence,
  } = useUIStore()

  const [hovered, setHovered] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const settingsPanelRef = useRef<HTMLDivElement>(null)

  // Close settings panel on outside click without breaking hover mode!
  useEffect(() => {
    if (!settingsOpen) return
    const onDocClick = (e: MouseEvent) => {
      if (settingsPanelRef.current && !settingsPanelRef.current.contains(e.target as Node)) {
        setSettingsOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [settingsOpen])

  // Never collapse while settings panel is open!
  const isCompact =
    !settingsOpen && (sidebarMode === 'compact' || (sidebarMode === 'hover' && !hovered))

  const navItems: NavItemConfig[] = [
    {
      label: fa.nav.dashboard,
      path: '/dashboard',
      icon: <Squares2X2Icon className="h-5 w-5" />,
      activeIcon: <Squares2X2Solid className="h-5 w-5" />,
      group: 'main',
    },
    {
      label: fa.nav.workspace,
      path: '/workspace',
      icon: <PhoneIcon className="h-5 w-5" />,
      activeIcon: <PhoneSolid className="h-5 w-5" />,
      badge: 'زنده',
      group: 'main',
    },
    {
      label: fa.nav.contacts,
      path: '/contacts',
      icon: <UsersIcon className="h-5 w-5" />,
      activeIcon: <UsersSolid className="h-5 w-5" />,
      group: 'main',
    },
    {
      label: fa.nav.appointments,
      path: '/appointments',
      icon: <CalendarDaysIcon className="h-5 w-5" />,
      activeIcon: <CalendarDaysSolid className="h-5 w-5" />,
      group: 'main',
    },
    {
      label: 'صف پذیرش و منابع',
      path: '/reception-queue',
      icon: <BuildingOffice2Icon className="h-5 w-5" />,
      activeIcon: <BuildingOffice2Solid className="h-5 w-5" />,
      badge: 'کلینیک',
      group: 'main',
    },
    {
      label: fa.nav.invoices,
      path: '/invoices',
      icon: <DocumentTextIcon className="h-5 w-5" />,
      activeIcon: <DocumentTextSolid className="h-5 w-5" />,
      group: 'main',
    },
    {
      label: 'بیمه‌ها و سهم بیمه',
      path: '/insurance',
      icon: <ShieldCheckIcon className="h-5 w-5" />,
      activeIcon: <ShieldCheckSolid className="h-5 w-5" />,
      group: 'main',
    },
    {
      label: 'باشگاه مشتریان (امتیاز)',
      path: '/loyalty',
      icon: <SparklesIcon className="h-5 w-5" />,
      activeIcon: <SparklesSolid className="h-5 w-5" />,
      badge: 'امتیاز',
      group: 'main',
    },
    {
      label: 'دفتر کل دوطرفه',
      path: '/accounting',
      icon: <BookOpenIcon className="h-5 w-5" />,
      activeIcon: <BookOpenSolid className="h-5 w-5" />,
      group: 'main',
    },
    {
      label: 'قیف فروش',
      path: '/leads',
      icon: <FunnelIcon className="h-5 w-5" />,
      activeIcon: <FunnelSolid className="h-5 w-5" />,
      group: 'main',
    },
    {
      label: fa.nav.calls,
      path: '/calls',
      icon: <PhoneArrowDownLeftIcon className="h-5 w-5" />,
      activeIcon: <PhoneArrowDownLeftSolid className="h-5 w-5" />,
      group: 'main',
    },
    {
      label: 'وظایف و پیگیری‌ها',
      path: '/tasks',
      icon: <ClipboardDocumentCheckIcon className="h-5 w-5" />,
      activeIcon: <ClipboardDocumentCheckSolid className="h-5 w-5" />,
      group: 'main',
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
      label: 'گردش کار هوشمند',
      path: '/workflows',
      icon: <BoltIcon className="h-5 w-5" />,
      activeIcon: <BoltSolid className="h-5 w-5" />,
      badge: 'خودکار',
      group: 'automation',
    },
    {
      label: 'مرکز اعلان‌ها',
      path: '/notifications',
      icon: <BellAlertIcon className="h-5 w-5" />,
      activeIcon: <BellAlertSolid className="h-5 w-5" />,
      group: 'automation',
    },
    {
      label: fa.nav.campaigns,
      path: '/campaigns',
      icon: <MegaphoneIcon className="h-5 w-5" />,
      activeIcon: <MegaphoneSolid className="h-5 w-5" />,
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
      label: 'صندوق پیام چندکاناله',
      path: '/inbox',
      icon: <InboxIcon className="h-5 w-5" />,
      activeIcon: <InboxSolid className="h-5 w-5" />,
      group: 'automation',
    },
    {
      label: 'مانیتور دیواری',
      path: '/wallboard',
      icon: <TvIcon className="h-5 w-5" />,
      activeIcon: <TvSolid className="h-5 w-5" />,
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
      devAllowed: true,
      group: 'admin',
    },
  ]

  const visibleItems = navItems.filter((item) => {
    if (!item.adminOnly) return true
    if (hasRole('owner')) return true
    if (item.devAllowed && hasRole('developer')) return true
    return false
  })

  const groups: Array<{ key: NavItemConfig['group']; title: string }> = [
    { key: 'main', title: 'بخش‌های اصلی' },
    { key: 'automation', title: 'هوش مصنوعی و اتوماسیون' },
    { key: 'admin', title: 'مدیریت سیستم' },
  ]

  const renderNavLink = (item: NavItemConfig, compactView: boolean) => {
    const isActive =
      location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)

    const linkContent = (
      <NavLink
        to={item.path}
        onClick={() => setMobileDrawerOpen(false)}
        className={cn(
          'flex items-center gap-3 font-medium transition-all duration-200 active:scale-95',
          compactView
            ? 'mx-auto h-11 w-11 justify-center rounded-full hover:scale-108'
            : sidebarDensity === 'compact'
              ? 'rounded-2xl px-3.5 py-2 text-xs hover:-translate-x-0.5'
              : 'rounded-2xl px-3.5 py-2.5 text-[13px] hover:-translate-x-0.5',
          isActive
            ? 'bg-gradient-to-l from-[#8C7BFF] to-[#6D5CE7] text-white font-black shadow-[0_8px_20px_rgba(140,123,255,0.32)]'
            : compactView
              ? 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-[#232528] dark:text-slate-300 dark:hover:bg-[#2D3035] dark:hover:text-white dark:hover:ring-1 dark:hover:ring-[#8C7BFF]/45'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#232528] dark:hover:text-white'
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
    )

    if (compactView) {
      return (
        <Tooltip key={item.path} delay={120}>
          <Tooltip.Trigger>{linkContent}</Tooltip.Trigger>
          <Tooltip.Content
            placement="left"
            className="rounded-full bg-[#1E2022] text-white border border-white/15 px-3 py-1.5 text-xs font-bold shadow-xl"
          >
            {item.label}
          </Tooltip.Content>
        </Tooltip>
      )
    }

    return <React.Fragment key={item.path}>{linkContent}</React.Fragment>
  }

  const renderSidebarBody = (compactView: boolean, isMobileSheet = false) => (
    <div className="relative flex h-full flex-col bg-white dark:bg-[#141517]" dir="rtl">
      {/* Minimal Obsidian Brand Header with Electric Lime Bolt */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-3.5 dark:border-white/[0.06]">
        <button
          type="button"
          onClick={() => {
            setMobileDrawerOpen(false)
            navigate('/dashboard')
          }}
          className={cn(
            'flex items-center gap-2.5 overflow-hidden text-right cursor-pointer',
            compactView && 'mx-auto'
          )}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#D9FF66]/15 text-[#D9FF66] dark:bg-transparent">
            <BoltSolid className="h-6 w-6 text-[#141517] dark:text-[#D9FF66]" />
          </div>
          {!compactView && (
            <div className="flex flex-col">
              <span className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
                {fa.appName}
              </span>
              <span className="text-[10px] font-bold text-emerald-600 dark:text-[#D9FF66]">
                پلتفرم پزشکی ۴.۰
              </span>
            </div>
          )}
        </button>

        {isMobileSheet && (
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Inline Floating Customization & Color Theme Panel (NEVER breaks in Hover or Compact mode!) */}
      {settingsOpen && (
        <div
          ref={settingsPanelRef}
          className="mx-3 mt-3 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#1E2022] p-3 shadow-2xl space-y-3 z-30"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <SwatchIcon className="h-4 w-4 text-blue-600" />
              شخصی‌سازی منو و رنگ سیستم
            </span>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="rounded-md p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          </div>

          {/* Full Custom Color Studio */}
          <CustomColorStudio compact />

          {!isMobileSheet && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                حالت نمایش سایدبار
              </span>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-white dark:bg-slate-900 p-1 border border-slate-200/70 dark:border-slate-700">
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
                      'rounded-lg py-1.5 text-[11px] font-bold transition-colors cursor-pointer',
                      sidebarMode === m.id
                        ? 'bg-[#8C7BFF] text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-700 dark:text-slate-300">نمایش فشرده</span>
            <Switch
              size="sm"
              isSelected={sidebarDensity === 'compact'}
              onChange={(v) => setSidebarDensity(v ? 'compact' : 'comfortable')}
            >
              <Switch.Content className="cursor-pointer">
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
              </Switch.Content>
            </Switch>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-700 dark:text-slate-300">نشانگرهای زنده</span>
            <Switch size="sm" isSelected={sidebarShowBadges} onChange={setSidebarShowBadges}>
              <Switch.Content className="cursor-pointer">
                <Switch.Control>
                  <Switch.Thumb />
                </Switch.Control>
              </Switch.Content>
            </Switch>
          </div>
        </div>
      )}

      {/* Clean Minimalist Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((group) => {
          const groupItems = visibleItems.filter((i) => i.group === group.key)
          if (groupItems.length === 0) return null

          return (
            <div key={group.key} className="space-y-1">
              {!compactView && (
                <div className="px-2.5 pb-1 text-[10px] font-bold text-slate-400 dark:text-slate-500">
                  {group.title}
                </div>
              )}
              <div className="space-y-0.5">
                {groupItems.map((item) => renderNavLink(item, compactView))}
              </div>
            </div>
          )
        })}
      </nav>

      {/* Persistent Bottom Controls (Settings ALWAYS accessible in Expanded, Compact & Hover modes!) */}
      <div className="shrink-0 border-t border-slate-100 p-2.5 dark:border-slate-800 space-y-2">
        {!compactView && (
          <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100/90 dark:bg-slate-800/80 p-1">
            {PRESENCE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setOperatorPresence(opt.key)}
                title={opt.label}
                className={cn(
                  'flex items-center justify-center gap-1 rounded-lg py-1.5 text-[10px] font-bold transition-all cursor-pointer',
                  operatorPresence === opt.key
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                )}
              >
                <span className={cn('h-2 w-2 rounded-full shrink-0', opt.dot)} />
                <span className="truncate">{opt.label}</span>
              </button>
            ))}
          </div>
        )}

        <div className={cn('flex items-center gap-1.5', compactView ? 'flex-col' : 'justify-between')}>
          <button
            type="button"
            onClick={() => setSettingsOpen((v) => !v)}
            aria-label="تنظیمات شخصی‌سازی سایدبار و رنگ سیستم"
            title="تنظیمات سایدبار و رنگ‌بندی سیستم"
            className={cn(
              'flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer',
              compactView ? 'w-10 h-10 p-0' : 'flex-1 bg-slate-100/80 dark:bg-slate-800/70',
              settingsOpen
                ? 'bg-[#8C7BFF] text-white'
                : 'text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
            )}
          >
            <AdjustmentsHorizontalIcon className="h-4 w-4 shrink-0" />
            {!compactView && <span>تنظیمات ظاهر و منو</span>}
          </button>

          {!isMobileSheet && (
            <button
              type="button"
              onClick={() => setSidebarMode(sidebarMode === 'compact' ? 'expanded' : 'compact')}
              title={compactView ? 'باز کردن ثابت سایدبار' : 'جمع کردن سایدبار'}
              className="hidden md:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {compactView ? (
                <ChevronLeftIcon className="h-4 w-4" />
              ) : (
                <ChevronRightIcon className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Sidebar with Framer Motion Spring Width + Floating Edge Toggle */}
      <motion.aside
        initial={false}
        animate={{ width: isCompact ? 76 : 256 }}
        transition={{ type: 'spring', stiffness: 320, damping: 30 }}
        onMouseEnter={() => sidebarMode === 'hover' && setHovered(true)}
        onMouseLeave={() => sidebarMode === 'hover' && !settingsOpen && setHovered(false)}
        className="sticky top-0 z-40 hidden md:flex flex-col h-[100dvh] shrink-0 border-l border-slate-200/80 dark:border-white/[0.06] bg-white dark:bg-[#141517]"
      >
        {/* Prominent Floating Expand/Collapse Edge Toggle */}
        <motion.button
          type="button"
          whileHover={{ scale: 1.12 }}
          whileTap={{ scale: 0.92 }}
          onClick={() => setSidebarMode(isCompact ? 'expanded' : 'compact')}
          aria-label={isCompact ? 'باز کردن سایدبار' : 'جمع کردن سایدبار'}
          title={isCompact ? 'باز کردن سایدبار' : 'جمع کردن سایدبار'}
          className="absolute top-[50px] -left-3.5 z-50 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-[#232528] text-slate-600 dark:text-slate-200 hover:bg-[#8C7BFF] hover:text-white hover:border-[#8C7BFF] shadow-lg transition-colors cursor-pointer"
        >
          {isCompact ? (
            <ChevronLeftIcon className="h-3.5 w-3.5 stroke-[2.5]" />
          ) : (
            <ChevronRightIcon className="h-3.5 w-3.5 stroke-[2.5]" />
          )}
        </motion.button>

        {renderSidebarBody(isCompact, false)}
      </motion.aside>

      {/* Mobile Slide-Over Menu */}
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
            <Drawer.Body className="h-full p-0">{renderSidebarBody(false, true)}</Drawer.Body>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </>
  )
}
