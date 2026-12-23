import { createBrowserRouter } from 'react-router';
import { Layout } from './components/Layout';

const page = <T extends string>(load: () => Promise<Record<T, React.ComponentType>>, name: T) => ({ lazy: () => load().then((m) => ({ Component: m[name] })) });

export const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, ...page(() => import('./pages/Home'), 'HomePage') },
      { path: 'tours', ...page(() => import('./pages/Tours'), 'ToursPage') },
      { path: 'search', ...page(() => import('./pages/Tours'), 'ToursPage') },
      { path: 'tours/:slug', ...page(() => import('./pages/TourDetail'), 'TourDetailPage') },
      { path: 'booking/success', ...page(() => import('./pages/Booking'), 'BookingSuccessPage') },
      { path: 'booking/:slug', ...page(() => import('./pages/Booking'), 'BookingPage') },
      { path: 'favorites', ...page(() => import('./pages/Favorites'), 'FavoritesPage') },
      { path: 'destinations', ...page(() => import('./pages/Discover'), 'DestinationsPage') },
      { path: 'destinations/:slug', ...page(() => import('./pages/Discover'), 'DestinationPage') },
      { path: 'companies', ...page(() => import('./pages/Discover'), 'CompaniesPage') },
      { path: 'companies/:slug', ...page(() => import('./pages/Discover'), 'CompanyPage') },
      { path: 'services/:slug', ...page(() => import('./pages/Discover'), 'ServicePage') },
      { path: 'travel-request', ...page(() => import('./pages/Requests'), 'TravelRequestPage') },
      { path: 'requests/:token', ...page(() => import('./pages/Requests'), 'RequestOffersPage') },
      { path: 'offers/:token', ...page(() => import('./pages/Requests'), 'OfferPage') },
      { path: 'forgot-password', ...page(() => import('./pages/Password'), 'ForgotPasswordPage') },
      { path: 'auth/reset-password', ...page(() => import('./pages/Password'), 'ResetPasswordPage') },
      { path: 'auth/verify-email', ...page(() => import('./pages/Password'), 'VerifyEmailPage') },
      { path: 'account', ...page(() => import('./pages/Account'), 'AccountPage') },
      { path: 'account/bookings/:id', ...page(() => import('./pages/Requests'), 'AccountBookingPage') },
      { path: 'account/requests/:id', lazy: () => import('./pages/Requests').then((m) => ({ Component: () => <m.RequestOffersPage account /> })) },
      { path: 'tickets/:key', ...page(() => import('./pages/Tickets'), 'TicketSetPage') },
      { path: 't/:code', ...page(() => import('./pages/Tickets'), 'TicketPage') },
      { path: 'partners', ...page(() => import('./pages/Info'), 'PartnersPage') },
      { path: 'about', ...page(() => import('./pages/Info'), 'AboutPage') },
      { path: 'contact', ...page(() => import('./pages/Info'), 'ContactPage') },
      { path: 'faq', ...page(() => import('./pages/Info'), 'FaqPage') },
      { path: 'legal/:kind', ...page(() => import('./pages/Info'), 'LegalPage') },
      { path: 'photo-credits', ...page(() => import('./pages/Info'), 'PhotoCreditsPage') },
      { path: '*', ...page(() => import('./pages/Info'), 'NotFoundPage') },
    ],
  },
]);
