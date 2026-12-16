import { createBrowserRouter, Navigate } from 'react-router';
import { RedirectIfAuthed, RequireAuth, RequirePermission } from './auth/guards';
import { AdminShell } from './layout/AdminShell';
import { AcceptInvitePage, ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from './pages/AuthPages';
import { LoginPage } from './pages/LoginPage';
import { Root } from './Root';

export const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { element: <RedirectIfAuthed />, children: [{ path: '/login', element: <LoginPage /> }, { path: '/forgot-password', element: <ForgotPasswordPage /> }] },
      // links from e-mails work whether or not someone is signed in on this device
      { path: '/auth/reset-password', element: <ResetPasswordPage /> },
      { path: '/auth/accept-invite', element: <AcceptInvitePage /> },
      { path: '/auth/verify-email', element: <VerifyEmailPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AdminShell />,
            children: [
              { element: <RequirePermission permission="platform.dashboard.view" />, children: [{ index: true, lazy: () => import('./pages/DashboardPage').then((m) => ({ Component: m.DashboardPage })) }] },
              {
                element: <RequirePermission permission="platform.companies.view" />,
                children: [
                  { path: 'companies', lazy: () => import('./pages/companies/CompaniesPage').then((m) => ({ Component: m.CompaniesPage })) },
                  { path: 'companies/:id', lazy: () => import('./pages/companies/CompanyDetailPage').then((m) => ({ Component: m.CompanyDetailPage })) },
                ],
              },
              {
                element: <RequirePermission permission="platform.listings.view" />,
                children: [
                  { path: 'moderation', lazy: () => import('./pages/moderation/ModerationPage').then((m) => ({ Component: m.ModerationPage })) },
                  { path: 'moderation/:tourId', lazy: () => import('./pages/moderation/TourReviewPage').then((m) => ({ Component: m.TourReviewPage })) },
                ],
              },
              { element: <RequirePermission permission="platform.customers.view" />, children: [{ path: 'customers', lazy: () => import('./pages/customers/CustomersPage').then((m) => ({ Component: m.CustomersPage })) }] },
              { element: <RequirePermission permission="platform.users.view" />, children: [{ path: 'users', lazy: () => import('./pages/users/UsersPage').then((m) => ({ Component: m.UsersPage })) }] },
              { element: <RequirePermission permission="platform.bookings.view" />, children: [{ path: 'bookings', lazy: () => import('./pages/bookings/BookingsPage').then((m) => ({ Component: m.BookingsPage })) }] },
              {
                element: <RequirePermission permission="platform.requests.view" />,
                children: [
                  { path: 'requests', lazy: () => import('./pages/requests/RequestsPage').then((m) => ({ Component: m.RequestsPage })) },
                  { path: 'requests/:id', lazy: () => import('./pages/requests/RequestDetailPage').then((m) => ({ Component: m.RequestDetailPage })) },
                ],
              },
              {
                element: <RequirePermission permission="platform.support.view" />,
                children: [
                  { path: 'support', lazy: () => import('./pages/support/SupportPage').then((m) => ({ Component: m.SupportPage })) },
                  { path: 'support/:id', lazy: () => import('./pages/support/TicketPage').then((m) => ({ Component: m.TicketPage })) },
                ],
              },
              {
                element: <RequirePermission permission="platform.commission.view" />,
                children: [
                  { path: 'finance', element: <Navigate to="/finance/commission" replace /> },
                  { path: 'finance/commission', lazy: () => import('./pages/finance/RulesPage').then((m) => ({ Component: m.RulesPage })) },
                  { path: 'finance/records', lazy: () => import('./pages/finance/RecordsPage').then((m) => ({ Component: m.RecordsPage })) },
                  { path: 'finance/settlements', lazy: () => import('./pages/finance/SettlementsPage').then((m) => ({ Component: m.SettlementsPage })) },
                  { path: 'finance/settlements/:id', lazy: () => import('./pages/finance/SettlementPage').then((m) => ({ Component: m.SettlementPage })) },
                ],
              },
              {
                element: <RequirePermission permission="platform.content.manage" />,
                children: [
                  { path: 'content', element: <Navigate to="/content/pages" replace /> },
                  { path: 'content/pages', lazy: () => import('./pages/content/PagesPage').then((m) => ({ Component: m.PagesPage })) },
                  { path: 'content/faq', lazy: () => import('./pages/content/FaqPage').then((m) => ({ Component: m.FaqPage })) },
                ],
              },
              { element: <RequirePermission permission="platform.premium.manage" />, children: [{ path: 'promotions', lazy: () => import('./pages/promotions/PromotionsPage').then((m) => ({ Component: m.PromotionsPage })) }] },
              {
                element: <RequirePermission permission="platform.config.manage" />,
                children: [
                  { path: 'settings', element: <Navigate to="/settings/config" replace /> },
                  { path: 'settings/config', lazy: () => import('./pages/settings/ConfigPage').then((m) => ({ Component: m.ConfigPage })) },
                  { path: 'settings/reference', lazy: () => import('./pages/settings/ReferencePage').then((m) => ({ Component: m.ReferencePage })) },
                ],
              },
              {
                element: <RequirePermission permission="platform.admins.view" />,
                children: [
                  { path: 'admins', lazy: () => import('./pages/team/AdminsPage').then((m) => ({ Component: m.AdminsPage })) },
                  { path: 'admins/roles', lazy: () => import('./pages/team/RolesPage').then((m) => ({ Component: m.RolesPage })) },
                ],
              },
              { element: <RequirePermission permission="platform.audit.view" />, children: [{ path: 'audit', lazy: () => import('./pages/audit/AuditPage').then((m) => ({ Component: m.AuditPage })) }] },
              { path: 'notifications', lazy: () => import('./pages/notifications/NotificationsPage').then((m) => ({ Component: m.NotificationsPage })) },
              { path: 'profile', lazy: () => import('./pages/profile/ProfilePage').then((m) => ({ Component: m.ProfilePage })) },
              { path: '*', lazy: () => import('./pages/NotFound').then((m) => ({ Component: m.NotFoundPage })) },
            ],
          },
        ],
      },
    ],
  },
]);
