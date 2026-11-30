import { createBrowserRouter } from 'react-router';
import { RedirectIfAuthed, RequireAuth, RequirePermission } from './auth/guards';
import { BusinessShell } from './layout/BusinessShell';
import { AcceptInvitePage, ForgotPasswordPage, LoginPage, RegisterPage, ResetPasswordPage, VerifyEmailPage } from './pages/AuthPages';
import { DashboardPage } from './pages/DashboardPage';
import { NotFoundPage } from './pages/NotFound';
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
              { path: '*', element: <NotFoundPage /> },
            ],
          },
        ],
      },
    ],
  },
]);
