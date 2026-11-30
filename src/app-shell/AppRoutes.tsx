import { Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { LoadingState } from '../components/ui/states'
import { AppShell } from '../components/layout/AppShell'
import { HomePage } from '../features/home/HomePage'
import { LoginPage } from '../features/auth/LoginPage'
import { ResetPasswordPage } from '../features/auth/ResetPasswordPage'
import { RequireAuth } from '../features/auth/RequireAuth'
import {
  ChildrenPage,
  ChildDetailPage,
  QrCardsPage,
  ClassesPage,
  ClassDetailPage,
  TodayPage,
  ClassDayPage,
  InvoicesPage,
  InvoiceDetailPage,
  ProofsPage,
  ReportsPage,
  BusPage,
  AnnouncementsPage,
  PortalLinksPage,
  EventInvitePage,
  PortalPage,
  PublicPage,
  PublicHome,
  PublicClasses,
  VisitPage,
  PublicEvents,
  PublicAbout,
  NotificationsPage,
  ActivityLogPage,
  FinancePage,
  MessagesPage,
  SuppliersPage,
  SettingsPage,
  MembersPage,
  ExportPage,
  MorePage,
  NotFoundPage,
} from './lazyPages'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route
        path="/n/:slug"
        element={
          <Suspense fallback={<LoadingState />}>
            <PublicPage />
          </Suspense>
        }
      >
        <Route
          index
          element={
            <Suspense fallback={<LoadingState />}>
              <PublicHome />
            </Suspense>
          }
        />
        <Route
          path="classes"
          element={
            <Suspense fallback={<LoadingState />}>
              <PublicClasses />
            </Suspense>
          }
        />
        <Route
          path="about"
          element={
            <Suspense fallback={<LoadingState />}>
              <PublicAbout />
            </Suspense>
          }
        />
        <Route
          path="events"
          element={
            <Suspense fallback={<LoadingState />}>
              <PublicEvents />
            </Suspense>
          }
        />
        <Route
          path="visit"
          element={
            <Suspense fallback={<LoadingState />}>
              <VisitPage />
            </Suspense>
          }
        />
      </Route>
      <Route
        path="/e/:code"
        element={
          <Suspense fallback={<LoadingState />}>
            <EventInvitePage />
          </Suspense>
        }
      />
      <Route
        path="/p/:token"
        element={
          <Suspense fallback={<LoadingState />}>
            <PortalPage />
          </Suspense>
        }
      />
      {/* جذر البوابة بلا توكن (3A-375): يقرأ جلسة الجهاز المخزنة */}
      <Route
        path="/p"
        element={
          <Suspense fallback={<LoadingState />}>
            <PortalPage />
          </Suspense>
        }
      />
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route
            path="/children"
            element={
              <Suspense fallback={<LoadingState />}>
                <ChildrenPage />
              </Suspense>
            }
          />
          <Route
            path="/children/:childId"
            element={
              <Suspense fallback={<LoadingState />}>
                <ChildDetailPage />
              </Suspense>
            }
          />
          <Route
            path="/qr-cards"
            element={
              <Suspense fallback={<LoadingState />}>
                <QrCardsPage />
              </Suspense>
            }
          />
          <Route
            path="/classes"
            element={
              <Suspense fallback={<LoadingState />}>
                <ClassesPage />
              </Suspense>
            }
          />
          <Route
            path="/classes/:classId"
            element={
              <Suspense fallback={<LoadingState />}>
                <ClassDetailPage />
              </Suspense>
            }
          />
          <Route
            path="/today"
            element={
              <Suspense fallback={<LoadingState />}>
                <TodayPage />
              </Suspense>
            }
          />
          <Route
            path="/today/:classId"
            element={
              <Suspense fallback={<LoadingState />}>
                <ClassDayPage />
              </Suspense>
            }
          />
          <Route
            path="/invoices"
            element={
              <Suspense fallback={<LoadingState />}>
                <InvoicesPage />
              </Suspense>
            }
          />
          <Route
            path="/invoices/:invoiceId"
            element={
              <Suspense fallback={<LoadingState />}>
                <InvoiceDetailPage />
              </Suspense>
            }
          />
          <Route
            path="/proofs"
            element={
              <Suspense fallback={<LoadingState />}>
                <ProofsPage />
              </Suspense>
            }
          />
          <Route
            path="/reports"
            element={
              <Suspense fallback={<LoadingState />}>
                <ReportsPage />
              </Suspense>
            }
          />
          <Route
            path="/bus"
            element={
              <Suspense fallback={<LoadingState />}>
                <BusPage />
              </Suspense>
            }
          />
          <Route
            path="/announcements"
            element={
              <Suspense fallback={<LoadingState />}>
                <AnnouncementsPage />
              </Suspense>
            }
          />
          <Route
            path="/portal-links"
            element={
              <Suspense fallback={<LoadingState />}>
                <PortalLinksPage />
              </Suspense>
            }
          />
          <Route
            path="/notifications"
            element={
              <Suspense fallback={<LoadingState />}>
                <NotificationsPage />
              </Suspense>
            }
          />
          <Route
            path="/finance"
            element={
              <Suspense fallback={<LoadingState />}>
                <FinancePage />
              </Suspense>
            }
          />
          <Route
            path="/suppliers"
            element={
              <Suspense fallback={<LoadingState />}>
                <SuppliersPage />
              </Suspense>
            }
          />
          <Route
            path="/messages"
            element={
              <Suspense fallback={<LoadingState />}>
                <MessagesPage />
              </Suspense>
            }
          />
          <Route
            path="/activity"
            element={
              <Suspense fallback={<LoadingState />}>
                <ActivityLogPage />
              </Suspense>
            }
          />
          <Route
            path="/settings"
            element={
              <Suspense fallback={<LoadingState />}>
                <SettingsPage />
              </Suspense>
            }
          />
          <Route
            path="/members"
            element={
              <Suspense fallback={<LoadingState />}>
                <MembersPage />
              </Suspense>
            }
          />
          <Route
            path="/export"
            element={
              <Suspense fallback={<LoadingState />}>
                <ExportPage />
              </Suspense>
            }
          />
          <Route
            path="/more"
            element={
              <Suspense fallback={<LoadingState />}>
                <MorePage />
              </Suspense>
            }
          />
          <Route
            path="*"
            element={
              <Suspense fallback={<LoadingState />}>
                <NotFoundPage />
              </Suspense>
            }
          />
        </Route>
      </Route>
    </Routes>
  )
}
