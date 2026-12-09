import { createBrowserRouter } from 'react-router';
import { RedirectIfAuthed, RequireAuth, RequirePermission } from './auth/guards';
import { AdminShell } from './layout/AdminShell';
import { LoginPage } from './pages/LoginPage';
import { Root } from './Root';

export const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { element: <RedirectIfAuthed />, children: [{ path: '/login', element: <LoginPage /> }] },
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
                  { path: 'finance/commission', lazy: () => import('./pages/finance/RulesPage').then((m) => ({ Component: m.RulesPage })) },
                  { path: 'finance/records', lazy: () => import('./pages/finance/RecordsPage').then((m) => ({ Component: m.RecordsPage })) },
                  { path: 'finance/settlements', lazy: () => import('./pages/finance/SettlementsPage').then((m) => ({ Component: m.SettlementsPage })) },
                  { path: 'finance/settlements/:id', lazy: () => import('./pages/finance/SettlementPage').then((m) => ({ Component: m.SettlementPage })) },
                ],
              },
              { path: 'profile', lazy: () => import('./pages/profile/ProfilePage').then((m) => ({ Component: m.ProfilePage })) },
              { path: '*', lazy: () => import('./pages/NotFound').then((m) => ({ Component: m.NotFoundPage })) },
            ],
          },
        ],
      },
    ],
  },
]);
