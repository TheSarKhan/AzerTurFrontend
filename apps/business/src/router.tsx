import { createBrowserRouter } from 'react-router';
import { RedirectIfAuthed, RequireAuth, RequirePermission } from './auth/guards';
import { BusinessShell } from './layout/BusinessShell';
import { AcceptInvitePage, ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage, VerifyEmailPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { NotFoundPage } from './pages/NotFound';
import { BookingDetailPage } from './pages/bookings/BookingDetail';
import { BookingsPage } from './pages/bookings/BookingsPage';
import { CompanyPage } from './pages/company/CompanyPage';
import { NotificationsPage } from './pages/notifications/NotificationsPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { TeamPage } from './pages/team/TeamPage';
import { FinancePage } from './pages/finance/FinancePage';
import { CustomerDetailPage } from './pages/customers/CustomerDetail';
import { CustomersPage } from './pages/customers/CustomersPage';
import { ServicesPage } from './pages/services/ServicesPage';
import { ServiceEditorPage } from './pages/services/ServiceEditor';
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
      { path: '/auth/reset-password', element: <ResetPasswordPage /> },
      { path: '/auth/accept-invite', element: <AcceptInvitePage /> },
      { path: '/auth/verify-email', element: <VerifyEmailPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <BusinessShell />,
            children: [
              { element: <RequirePermission permission="dashboard.view" />, children: [{ index: true, element: <DashboardPage /> }] },
              { element: <RequirePermission permission="bookings.view" />, children: [{ path: 'bookings', element: <BookingsPage /> }, { path: 'bookings/:id', element: <BookingDetailPage /> }] },
              { element: <RequirePermission permission="customers.view" />, children: [{ path: 'customers', element: <CustomersPage /> }, { path: 'customers/:id', element: <CustomerDetailPage /> }] },
              { element: <RequirePermission permission="finance.view" />, children: [{ path: 'finance', element: <FinancePage /> }] },
              { element: <RequirePermission permission="employees.view" />, children: [{ path: 'team', element: <TeamPage /> }] },
              { element: <RequirePermission permission="reports.view" />, children: [{ path: 'reports', element: <ReportsPage /> }] },
              { element: <RequirePermission permission="services.view" />, children: [{ path: 'services', element: <ServicesPage /> }, { path: 'services/:id', element: <ServiceEditorPage /> }] },
              { element: <RequirePermission permission="settings.view" />, children: [{ path: 'company', element: <CompanyPage /> }] },
              { path: 'notifications', element: <NotificationsPage /> },
              { path: 'profile', element: <ProfilePage /> },
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]);
