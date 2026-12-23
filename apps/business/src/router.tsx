import { createBrowserRouter } from 'react-router';
import { RedirectIfAuthed, RequireAuth, RequirePermission, ScannerHome } from './auth/guards';
import { BusinessShell } from './layout/BusinessShell';
import { AcceptInvitePage, ForgotPasswordPage, HandoffPage, LoginPage, RegisterPage, ResetPasswordPage, VerifyEmailPage } from './pages/AuthPages';
import { Root } from './Root';

export const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      {
        element: <RedirectIfAuthed />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/register', element: <RegisterPage /> },
          { path: '/forgot-password', element: <ForgotPasswordPage /> },
        ],
      },
      { path: '/auth/handoff', element: <HandoffPage /> },
      { path: '/auth/reset-password', element: <ResetPasswordPage /> },
      { path: '/auth/accept-invite', element: <AcceptInvitePage /> },
      { path: '/auth/verify-email', element: <VerifyEmailPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <BusinessShell />,
            children: [
              { element: <ScannerHome />, children: [{ element: <RequirePermission permission="dashboard.view" />, children: [{ index: true, lazy: () => import('./pages/DashboardPage').then((m) => ({ Component: m.DashboardPage })) }] }] },
              { element: <RequirePermission permission="tickets.scan" />, children: [{ path: 'scan', lazy: () => import('./pages/ScanPage').then((m) => ({ Component: m.ScanPage })) }] },
              { element: <RequirePermission permission="bookings.view" />, children: [{ path: 'bookings', lazy: () => import('./pages/bookings/BookingsPage').then((m) => ({ Component: m.BookingsPage })) }, { path: 'bookings/:id', lazy: () => import('./pages/bookings/BookingDetail').then((m) => ({ Component: m.BookingDetailPage })) }] },
              { element: <RequirePermission permission="customers.view" />, children: [{ path: 'customers', lazy: () => import('./pages/customers/CustomersPage').then((m) => ({ Component: m.CustomersPage })) }, { path: 'customers/:id', lazy: () => import('./pages/customers/CustomerDetail').then((m) => ({ Component: m.CustomerDetailPage })) }] },
              { element: <RequirePermission permission="requests.view" />, children: [{ path: 'requests', lazy: () => import('./pages/requests/RequestsPage').then((m) => ({ Component: m.RequestsPage })) }, { path: 'requests/:id', lazy: () => import('./pages/requests/RequestDetail').then((m) => ({ Component: m.RequestDetailPage })) }] },
              {
                element: <RequirePermission permission="quotations.view" />,
                children: [
                  { path: 'quotations', lazy: () => import('./pages/quotations/QuotationsPage').then((m) => ({ Component: m.QuotationsPage })) },
                  { path: 'quotations/:id', lazy: () => import('./pages/quotations/QuotationDetail').then((m) => ({ Component: m.QuotationDetailPage })) },
                ],
              },
              {
                element: <RequirePermission permission="quotations.create" />,
                children: [{ path: 'quotations/new', lazy: () => import('./pages/quotations/QuotationEditor').then((m) => ({ Component: m.QuotationEditorPage })) }],
              },
              {
                element: <RequirePermission permission="quotations.update" />,
                children: [{ path: 'quotations/:id/edit', lazy: () => import('./pages/quotations/QuotationEditor').then((m) => ({ Component: m.QuotationEditorPage })) }],
              },
              {
                element: <RequirePermission permission="finance.view" />,
                children: [
                  {
                    path: 'finance',
                    lazy: () => import('./pages/finance/FinancePage').then((m) => ({ Component: m.FinanceLayout })),
                    children: [
                      { index: true, lazy: () => import('./pages/finance/FinancePage').then((m) => ({ Component: m.FinanceOverviewPage })) },
                      { path: 'payments', lazy: () => import('./pages/finance/FinancePage').then((m) => ({ Component: m.FinancePaymentsPage })) },
                      { path: 'expenses', lazy: () => import('./pages/finance/FinancePage').then((m) => ({ Component: m.FinanceExpensesPage })) },
                    ],
                  },
                ],
              },
              { element: <RequirePermission permission="employees.view" />, children: [{ path: 'team', lazy: () => import('./pages/team/TeamPage').then((m) => ({ Component: m.TeamPage })) }] },
              { element: <RequirePermission permission="reports.view" />, children: [{ path: 'reports', lazy: () => import('./pages/reports/ReportsPage').then((m) => ({ Component: m.ReportsPage })) }] },
              { element: <RequirePermission permission="services.view" />, children: [{ path: 'services', lazy: () => import('./pages/services/ServicesPage').then((m) => ({ Component: m.ServicesPage })) }, { path: 'services/:id', lazy: () => import('./pages/services/ServiceEditor').then((m) => ({ Component: m.ServiceEditorPage })) }] },
              { element: <RequirePermission permission="settings.view" />, children: [{ path: 'company', lazy: () => import('./pages/company/CompanyPage').then((m) => ({ Component: m.CompanyPage })) }] },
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
