import React from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  Squares2X2Icon,
  PhoneIcon,
  UsersIcon,
  CalendarDaysIcon,
  Bars3Icon,
} from '@heroicons/react/24/outline'
import {
  Squares2X2Icon as Squares2X2Solid,
  PhoneIcon as PhoneSolid,
  UsersIcon as UsersSolid,
  CalendarDaysIcon as CalendarDaysSolid,
} from '@heroicons/react/24/solid'
import { useUIStore } from '../../stores/uiStore'
import { cn } from '../../lib/utils'

/**
 * Floating Liquid-Glass Mobile Dock:
 * - Frosted multi-layer glass (`backdrop-blur-2xl`), floating margin from screen edges,
 *   proportional container max-width, glowing active pill, and safe-area inset support.
 */
export const MobileBottomDock: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { setMobileDrawerOpen } = useUIStore()

  const items = [
    {
      id: 'dashboard',
      label: 'داشبورد',
      path: '/dashboard',
      icon: <Squares2X2Icon className="h-5 w-5" />,
      activeIcon: <Squares2X2Solid className="h-5 w-5" />,
    },
    {
      id: 'workspace',
      label: 'تماس‌ها',
      path: '/workspace',
      icon: <PhoneIcon className="h-5 w-5" />,
      activeIcon: <PhoneSolid className="h-5 w-5" />,
    },
    {
      id: 'contacts',
      label: 'مشتریان',
      path: '/contacts',
      icon: <UsersIcon className="h-5 w-5" />,
      activeIcon: <UsersSolid className="h-5 w-5" />,
    },
    {
      id: 'appointments',
      label: 'نوبت‌ها',
      path: '/appointments',
      icon: <CalendarDaysIcon className="h-5 w-5" />,
      activeIcon: <CalendarDaysSolid className="h-5 w-5" />,
    },
  ]

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none md:hidden"
      dir="rtl"
    >
      <nav
        aria-label="ناوبری موبایل"
        className="pointer-events-auto mx-auto max-w-sm rounded-[26px] border border-white/65 dark:border-slate-700/70 bg-white/75 dark:bg-slate-900/75 backdrop-blur-2xl shadow-[0_12px_36px_-6px_rgba(15,23,42,0.22)] dark:shadow-[0_14px_40px_-6px_rgba(0,0,0,0.65)] px-2 py-1.5"
      >
        <div className="grid grid-cols-5 items-center gap-1">
          {items.map((item) => {
            const isActive =
              location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.path)}
                className={cn(
                  'relative flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-2xl transition-all duration-200 active:scale-95 cursor-pointer',
                  isActive
                    ? 'bg-blue-600/12 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 font-extrabold shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                {isActive ? item.activeIcon : item.icon}
                <span className="text-[10px] leading-none tracking-tight">{item.label}</span>
              </button>
            )
          })}

          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-2xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white active:scale-95 transition-all cursor-pointer"
          >
            <Bars3Icon className="h-5 w-5" />
            <span className="text-[10px] leading-none tracking-tight">منو</span>
          </button>
        </div>
      </nav>
    </div>
  )
}
