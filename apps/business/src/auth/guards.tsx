import { Button, EmptyState, Logo, Spinner } from '@aztrip/ui';
import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from './AuthProvider';

export function FullPageSpinner() {
  return (
    <div className="flex min-h-dvh items-center justify-center text-muted">
      <Spinner size={28} label="Yüklənir" />
    </div>
  );
}

/** Shown instead of the panel until an admin lets the company in. */
function CompanyWaiting({ rejected }: { rejected: boolean }) {
  const { me, reload, logout } = useAuth();
  const [checking, setChecking] = useState(false);
  const check = async () => {
    setChecking(true);
    try {
      await reload();
    } finally {
      setChecking(false);
    }
  };
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <Logo />
      <h1 className="type-p-title mt-4 text-fg">{rejected ? 'Müraciət qəbul edilmədi' : 'Müraciətiniz yoxlanılır'}</h1>
      <p className="type-p-body max-w-md text-fg-2">
        {rejected
          ? `${me?.company?.name ?? 'Şirkət'} üçün müraciət rədd edildi. Ətraflı məlumat üçün AzTrip ilə əlaqə saxlayın.`
          : `${me?.company?.name ?? 'Şirkət'} üçün müraciət bizə çatıb. Təsdiqlənən kimi panel açılacaq.`}
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        {!rejected && <Button loading={checking} onClick={() => void check()}>Yenidən yoxla</Button>}
        <Button variant="secondary" onClick={() => void logout()}>Çıxış</Button>
      </div>
    </main>
  );
}

/** Everything behind the login. Remembers where the user was headed. */
export function RequireAuth() {
  const { status, me } = useAuth();
  const loc = useLocation();
  if (status === 'loading') return <FullPageSpinner />;
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  const company = me?.company?.status;
  if (company === 'PENDING_REVIEW' || company === 'UNDER_REVIEW' || company === 'REJECTED') return <CompanyWaiting rejected={company === 'REJECTED'} />;
  return <Outlet />;
}

export function RedirectIfAuthed() {
  const { status } = useAuth();
  if (status === 'loading') return <FullPageSpinner />;
  if (status === 'authenticated') return <Navigate to="/" replace />;
  return <Outlet />;
}

/** Route-level permission check; the API enforces it too, this only explains it. */
export function RequirePermission({ permission }: { permission: string }) {
  const { can } = useAuth();
  if (!can(permission)) return <EmptyState kind="permission" />;
  return <Outlet />;
}

/** Door staff have no dashboard, so the home address takes them straight to the scanner. */
export function ScannerHome() {
  const { can } = useAuth();
  const { pathname } = useLocation();
  if (pathname === '/' && !can('dashboard.view') && can('tickets.scan')) return <Navigate to="/scan" replace />;
  return <Outlet />;
}
