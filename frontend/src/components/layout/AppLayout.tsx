import React from 'react'
import { Outlet, Navigate } from 'react-router-dom'
import { Header } from './Header'
import { Sidebar } from './Sidebar'
import { MobileBottomDock } from './MobileBottomDock'
import { CommandPalette } from '../devigner/CommandPalette'
import { SipPhoneWidget } from '../../features/calls/components/SipPhoneWidget'
import { ActionMorph } from '../uiarc/ActionMorph'
import { useAuthStore } from '../../stores/authStore'

export const AppLayout: React.FC = () => {
  const { isAuthenticated } = useAuthStore()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="flex min-h-[100dvh] bg-background text-foreground antialiased selection:bg-primary selection:text-white">
      {/* Interactive Desktop Sidebar + Mobile Drawer */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header />

        <main className="flex-1 min-w-0 p-4 md:p-6 lg:p-8 max-w-[1440px] w-full mx-auto pb-28 md:pb-8">
          <Outlet />
        </main>

        {/* Mobile Standard Bottom Navigation Bar */}
        <MobileBottomDock />

        {/* Global Interactive SIP Softphone Keypad */}
        <SipPhoneWidget />

        {/* Global ActionMorph Quick Composer FAB */}
        <ActionMorph />

        {/* Global Command Palette */}
        <CommandPalette />
      </div>
    </div>
  )
}
