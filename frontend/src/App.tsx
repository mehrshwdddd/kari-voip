import React, { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppLayout } from './components/layout/AppLayout'

const LoginPage = lazy(() => import('./features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const SetupWizardPage = lazy(() => import('./features/setup/pages/SetupWizardPage').then((m) => ({ default: m.SetupWizardPage })))
const DashboardPage = lazy(() => import('./features/dashboard/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const ReceptionistWorkspacePage = lazy(() => import('./features/calls/pages/ReceptionistWorkspacePage').then((m) => ({ default: m.ReceptionistWorkspacePage })))
const CallsHistoryPage = lazy(() => import('./features/calls/pages/CallsHistoryPage').then((m) => ({ default: m.CallsHistoryPage })))
const CampaignsPage = lazy(() => import('./features/campaigns/pages/CampaignsPage').then((m) => ({ default: m.CampaignsPage })))
const CampaignDetailPage = lazy(() => import('./features/campaigns/pages/CampaignDetailPage').then((m) => ({ default: m.CampaignDetailPage })))
const AppointmentsPage = lazy(() => import('./features/appointments/pages/AppointmentsPage').then((m) => ({ default: m.AppointmentsPage })))
const InvoicesPage = lazy(() => import('./features/billing/pages/InvoicesPage').then((m) => ({ default: m.InvoicesPage })))
const MessagingPage = lazy(() => import('./features/messaging/pages/MessagingPage').then((m) => ({ default: m.MessagingPage })))
const AIReceptionistPage = lazy(() => import('./features/ai-receptionist/pages/AIReceptionistPage').then((m) => ({ default: m.AIReceptionistPage })))
const ReportsPage = lazy(() => import('./features/reports/pages/ReportsPage').then((m) => ({ default: m.ReportsPage })))
const ContactsPage = lazy(() => import('./features/contacts/pages/ContactsPage').then((m) => ({ default: m.ContactsPage })))
const ContactProfilePage = lazy(() => import('./features/contacts/pages/ContactProfilePage').then((m) => ({ default: m.ContactProfilePage })))
const BranchesPage = lazy(() => import('./features/branches/pages/BranchesPage').then((m) => ({ default: m.BranchesPage })))
const UsersPage = lazy(() => import('./features/users/pages/UsersPage').then((m) => ({ default: m.UsersPage })))
const SettingsPage = lazy(() => import('./features/settings/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const DeveloperPage = lazy(() => import('./features/developer/pages/DeveloperPage').then((m) => ({ default: m.DeveloperPage })))

const PageLoader: React.FC = () => (
  <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-500 dark:text-gray-400" dir="rtl">
    <div className="flex items-center gap-2.5">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
      <span>در حال بارگذاری ماژول...</span>
    </div>
  </div>
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 1000 * 30, // 30 seconds
    },
  },
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public Authentication & Setup Wizard */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/setup" element={<SetupWizardPage />} />

            {/* Protected Application Workspace */}
            <Route path="/" element={<AppLayout />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="workspace" element={<ReceptionistWorkspacePage />} />
              <Route path="calls" element={<CallsHistoryPage />} />
              <Route path="campaigns" element={<CampaignsPage />} />
              <Route path="campaigns/:id" element={<CampaignDetailPage />} />
              <Route path="appointments" element={<AppointmentsPage />} />
              <Route path="invoices" element={<InvoicesPage />} />
              <Route path="messaging" element={<MessagingPage />} />
              <Route path="ai-receptionist" element={<AIReceptionistPage />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="contacts" element={<ContactsPage />} />
              <Route path="contacts/:id" element={<ContactProfilePage />} />
              <Route path="branches" element={<BranchesPage />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="developer" element={<DeveloperPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
