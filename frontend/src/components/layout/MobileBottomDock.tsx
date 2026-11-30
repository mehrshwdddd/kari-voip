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
 * Standard Mobile-First Bottom Tab Bar (5 items, >=44px touch targets, safe-area inset, solid active icons).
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
    <nav
      aria-label="ناوبری موبایل"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-200/90 bg-white/95 backdrop-blur-lg dark:border-slate-800 dark:bg-slate-900/95 md:hidden pb-[env(safe-area-inset-bottom)]"
      dir="rtl"
    >
      <div className="grid grid-cols-5 h-16 items-center px-1">
        {items.map((item) => {
          const isActive =
            location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate(item.path)}
              className={cn(
                'flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl transition-colors active:scale-95',
                isActive
                  ? 'text-primary font-bold'
                  : 'text-slate-500 dark:text-slate-400'
              )}
            >
              {isActive ? item.activeIcon : item.icon}
              <span className="text-[10px] leading-none">{item.label}</span>
            </button>
          )
        })}

        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl text-slate-500 dark:text-slate-400 active:scale-95"
        >
          <Bars3Icon className="h-5 w-5" />
          <span className="text-[10px] leading-none">منو</span>
        </button>
      </div>
    </nav>
  )
}
