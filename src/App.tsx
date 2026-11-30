import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './lib/AuthProvider'
import { registerRouteLoaders } from './lib/routePrefetch'
import { ToastProvider } from './components/ui/Toast'
import { AppRoutes } from './app-shell/AppRoutes'
import { LocaleEffect, NativeEffect } from './app-shell/effects'

registerRouteLoaders({
  '/children': () => import('./features/children/ChildrenPage'),
  '/today': () => import('./features/classday/TodayPage'),
  '/invoices': () => import('./features/invoices/InvoicesPage'),
  '/more': () => import('./features/settings/MorePage'),
  '/classes': () => import('./features/classes/ClassesPage'),
  '/reports': () => import('./features/reports/ReportsPage'),
  '/bus': () => import('./features/bus/BusPage'),
  '/announcements': () => import('./features/announcements/AnnouncementsPage'),
  '/portal-links': () => import('./features/portal/PortalLinksPage'),
  '/proofs': () => import('./features/proofs/ProofsPage'),
  '/activity': () => import('./features/activity/ActivityLogPage'),
  '/finance': () => import('./features/finance/FinancePage'),
  '/suppliers': () => import('./features/suppliers/SuppliersPage'),
  '/messages': () => import('./features/messages/MessagesPage'),
  '/qa': () => import('./features/qa/QaPage'),
  '/tours': () => import('./features/tours/ToursPage'),
  '/staff': () => import('./features/staff/StaffPage'),
  '/licensing': () => import('./features/licensing/LicensingPage'),
  '/ops': () => import('./features/ops/OpsPage'),
  '/assistant': () => import('./features/assistant/AssistantPage'),
  '/branches': () => import('./features/branches/BranchesPage'),
  '/events': () => import('./features/events/EventsPage'),
  '/settings': () => import('./features/settings/SettingsPage'),
  '/members': () => import('./features/settings/MembersPage'),
  '/export': () => import('./features/settings/ExportPage'),
  '/notifications': () => import('./features/notifications/NotificationsPage'),
})

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <LocaleEffect />
            <NativeEffect />
            <AppRoutes />
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
