import { lazy } from 'react'

/*
 * تقسيم المسارات (نمط المدرس): الشاشات غير الأولية كسولة في chunks
 * مستقلة. في الحزمة الأولية: القشرة + الدخول + الرئيسية فقط.
 * البوابة العامة /p/:token خارج القشرة والمصادقة تماماً (وصول بالتوكن).
 */
export const ChildrenPage = lazy(() =>
  import('../features/children/ChildrenPage').then((m) => ({ default: m.ChildrenPage })),
)
export const ChildDetailPage = lazy(() =>
  import('../features/children/ChildDetailPage').then((m) => ({
    default: m.ChildDetailPage,
  })),
)
export const QrCardsPage = lazy(() =>
  import('../features/children/QrCardsPage').then((m) => ({ default: m.QrCardsPage })),
)
export const ClassesPage = lazy(() =>
  import('../features/classes/ClassesPage').then((m) => ({ default: m.ClassesPage })),
)
export const ClassDetailPage = lazy(() =>
  import('../features/classes/ClassDetailPage').then((m) => ({
    default: m.ClassDetailPage,
  })),
)
export const TodayPage = lazy(() =>
  import('../features/classday/TodayPage').then((m) => ({ default: m.TodayPage })),
)
export const ClassDayPage = lazy(() =>
  import('../features/classday/ClassDayPage').then((m) => ({ default: m.ClassDayPage })),
)
export const InvoicesPage = lazy(() =>
  import('../features/invoices/InvoicesPage').then((m) => ({ default: m.InvoicesPage })),
)
export const InvoiceDetailPage = lazy(() =>
  import('../features/invoices/InvoiceDetailPage').then((m) => ({
    default: m.InvoiceDetailPage,
  })),
)
export const ProofsPage = lazy(() =>
  import('../features/proofs/ProofsPage').then((m) => ({ default: m.ProofsPage })),
)
export const ReportsPage = lazy(() =>
  import('../features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })),
)
export const BusPage = lazy(() =>
  import('../features/bus/BusPage').then((m) => ({ default: m.BusPage })),
)
export const AnnouncementsPage = lazy(() =>
  import('../features/announcements/AnnouncementsPage').then((m) => ({
    default: m.AnnouncementsPage,
  })),
)
export const PortalLinksPage = lazy(() =>
  import('../features/portal/PortalLinksPage').then((m) => ({
    default: m.PortalLinksPage,
  })),
)
export const EventInvitePage = lazy(() => import('../features/events/EventInvitePage'))
export const PortalPage = lazy(() =>
  import('../features/portal/PortalPage').then((m) => ({ default: m.PortalPage })),
)
export const PublicPage = lazy(() => import('../features/public/PublicPage'))
export const PublicHome = lazy(() =>
  import('../features/public/PublicPage').then((m) => ({ default: m.PublicHome })),
)
export const PublicClasses = lazy(() =>
  import('../features/public/PublicPage').then((m) => ({ default: m.PublicClasses })),
)
export const VisitPage = lazy(() => import('../features/public/VisitPage'))
export const PublicEvents = lazy(() => import('../features/public/PublicEvents'))
export const PublicAbout = lazy(() =>
  import('../features/public/PublicPage').then((m) => ({ default: m.PublicAbout })),
)
export const NotificationsPage = lazy(() =>
  import('../features/notifications/NotificationsPage').then((m) => ({
    default: m.NotificationsPage,
  })),
)
export const ActivityLogPage = lazy(() =>
  import('../features/activity/ActivityLogPage').then((m) => ({
    default: m.ActivityLogPage,
  })),
)
export const FinancePage = lazy(() =>
  import('../features/finance/FinancePage').then((m) => ({
    default: m.FinancePage,
  })),
)
export const MessagesPage = lazy(() =>
  import('../features/messages/MessagesPage').then((m) => ({
    default: m.MessagesPage,
  })),
)
export const SuppliersPage = lazy(() =>
  import('../features/suppliers/SuppliersPage').then((m) => ({
    default: m.SuppliersPage,
  })),
)
export const SettingsPage = lazy(() =>
  import('../features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)
export const MembersPage = lazy(() =>
  import('../features/settings/MembersPage').then((m) => ({ default: m.MembersPage })),
)
export const ExportPage = lazy(() =>
  import('../features/settings/ExportPage').then((m) => ({ default: m.ExportPage })),
)
export const MorePage = lazy(() =>
  import('../features/settings/MorePage').then((m) => ({ default: m.MorePage })),
)
export const NotFoundPage = lazy(() =>
  import('../features/notfound/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
)
