import React, { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppLayout } from './components/layout/AppLayout'
import { RoleGuard } from './components/layout/RoleGuard'

const LandingPage = lazy(() => import('./features/landing/pages/LandingPage').then((m) => ({ default: m.LandingPage })))
const LoginPage = lazy(() => import('./features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })))
const TwoFactorPage = lazy(() => import('./features/auth/pages/TwoFactorPage').then((m) => ({ default: m.TwoFactorPage })))
const SetupWizardPage = lazy(() => import('./features/setup/pages/SetupWizardPage').then((m) => ({ default: m.SetupWizardPage })))
const PortalLoginPage = lazy(() => import('./features/portal/pages/PortalLoginPage').then((m) => ({ default: m.PortalLoginPage })))
const PortalDashboardPage = lazy(() => import('./features/portal/pages/PortalDashboardPage').then((m) => ({ default: m.PortalDashboardPage })))
const ProfilePage = lazy(() => import('./features/profile/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })))
const WallboardPage = lazy(() => import('./features/wallboard/pages/WallboardPage').then((m) => ({ default: m.WallboardPage })))
const DashboardPage = lazy(() => import('./features/dashboard/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })))
const ReceptionistWorkspacePage = lazy(() => import('./features/calls/pages/ReceptionistWorkspacePage').then((m) => ({ default: m.ReceptionistWorkspacePage })))
const CallsHistoryPage = lazy(() => import('./features/calls/pages/CallsHistoryPage').then((m) => ({ default: m.CallsHistoryPage })))
const CampaignsPage = lazy(() => import('./features/campaigns/pages/CampaignsPage').then((m) => ({ default: m.CampaignsPage })))
const CampaignDetailPage = lazy(() => import('./features/campaigns/pages/CampaignDetailPage').then((m) => ({ default: m.CampaignDetailPage })))
const AppointmentsPage = lazy(() => import('./features/appointments/pages/AppointmentsPage').then((m) => ({ default: m.AppointmentsPage })))
const InvoicesPage = lazy(() => import('./features/billing/pages/InvoicesPage').then((m) => ({ default: m.InvoicesPage })))
const InsurancePage = lazy(() => import('./features/insurance/pages/InsurancePage').then((m) => ({ default: m.InsurancePage })))
const LoyaltyPage = lazy(() => import('./features/loyalty/pages/LoyaltyPage').then((m) => ({ default: m.LoyaltyPage })))
const LedgerPage = lazy(() => import('./features/accounting/pages/LedgerPage').then((m) => ({ default: m.LedgerPage })))
const LeadPipelinePage = lazy(() => import('./features/leads/pages/LeadPipelinePage').then((m) => ({ default: m.LeadPipelinePage })))
const MessagingPage = lazy(() => import('./features/messaging/pages/MessagingPage').then((m) => ({ default: m.MessagingPage })))
const AIReceptionistPage = lazy(() => import('./features/ai-receptionist/pages/AIReceptionistPage').then((m) => ({ default: m.AIReceptionistPage })))
const ReportsPage = lazy(() => import('./features/reports/pages/ReportsPage').then((m) => ({ default: m.ReportsPage })))
const ContactsPage = lazy(() => import('./features/contacts/pages/ContactsPage').then((m) => ({ default: m.ContactsPage })))
const ContactProfilePage = lazy(() => import('./features/contacts/pages/ContactProfilePage').then((m) => ({ default: m.ContactProfilePage })))
const BranchesPage = lazy(() => import('./features/branches/pages/BranchesPage').then((m) => ({ default: m.BranchesPage })))
const UsersPage = lazy(() => import('./features/users/pages/UsersPage').then((m) => ({ default: m.UsersPage })))
const SettingsPage = lazy(() => import('./features/settings/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const DeveloperPage = lazy(() => import('./features/developer/pages/DeveloperPage').then((m) => ({ default: m.DeveloperPage })))
const WorkflowsPage = lazy(() => import('./features/workflows/pages/WorkflowsPage').then((m) => ({ default: m.WorkflowsPage })))
const TasksPage = lazy(() => import('./features/tasks/pages/TasksPage').then((m) => ({ default: m.TasksPage })))
const NotificationsPage = lazy(() => import('./features/notifications/pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })))
const ReceptionQueuePage = lazy(() => import('./features/reception/pages/ReceptionQueuePage').then((m) => ({ default: m.ReceptionQueuePage })))
const InboxPage = lazy(() => import('./features/inbox/pages/InboxPage').then((m) => ({ default: m.InboxPage })))
const FeedbackPage = lazy(() => import('./features/feedback/pages/FeedbackPage').then((m) => ({ default: m.FeedbackPage })))

const PageLoader: React.FC = () => (
  <div className="flex min-h-[40vh] items-center justify-center text-sm text-slate-500 dark:text-slate-400" dir="rtl">
    <div className="flex items-center gap-2.5">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
      <span>در حال بارگذاری ماژول...</span>
    </div>
  </div>
)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 1000 * 30,
    },
  },
})

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Portal 1: Public Commercial Landing, Login & Setup */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/2fa" element={<TwoFactorPage />} />
            <Route path="/setup" element={<SetupWizardPage />} />

            {/* Portal 2: Isolated Customer Self-Service Portal (OTP) */}
            <Route path="/portal" element={<PortalLoginPage />} />
            <Route path="/portal/dashboard" element={<PortalDashboardPage />} />
            <Route path="/feedback/:token" element={<FeedbackPage />} />

            {/* Portal 3 & 4: Staff Workspace & Role-Guarded Super Admin Console */}
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/app/dashboard" element={<DashboardPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/app/profile" element={<ProfilePage />} />
              <Route path="/wallboard" element={<WallboardPage />} />
              <Route path="/workspace" element={<ReceptionistWorkspacePage />} />
              <Route path="/calls" element={<CallsHistoryPage />} />
              <Route path="/campaigns" element={<CampaignsPage />} />
              <Route path="/campaigns/:id" element={<CampaignDetailPage />} />
              <Route path="/appointments" element={<AppointmentsPage />} />
              <Route path="/reception-queue" element={<ReceptionQueuePage />} />
              <Route path="/invoices" element={<InvoicesPage />} />
              <Route path="/insurance" element={<InsurancePage />} />
              <Route path="/loyalty" element={<LoyaltyPage />} />
              <Route path="/accounting" element={<LedgerPage />} />
              <Route path="/leads" element={<LeadPipelinePage />} />
              <Route path="/messaging" element={<MessagingPage />} />
              <Route path="/inbox" element={<InboxPage />} />
              <Route path="/ai-receptionist" element={<AIReceptionistPage />} />
              <Route path="/workflows" element={<WorkflowsPage />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/contacts" element={<ContactsPage />} />
              <Route path="/contacts/:id" element={<ContactProfilePage />} />
              <Route path="/branches" element={<BranchesPage />} />

              {/* Super Admin / Owner Role-Guarded Routes */}
              <Route
                path="/users"
                element={
                  <RoleGuard roles={['owner']} permissions={['users.view']}>
                    <UsersPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/settings"
                element={
                  <RoleGuard roles={['owner']} permissions={['settings.manage']}>
                    <SettingsPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/developer"
                element={
                  <RoleGuard roles={['owner', 'developer']} permissions={['developer.manage']}>
                    <DeveloperPage />
                  </RoleGuard>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <RoleGuard roles={['owner']} permissions={['settings.manage']}>
                    <SettingsPage />
                  </RoleGuard>
                }
              />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
