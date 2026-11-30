import { ToastProvider, UiProvider, type LinkProps } from '@aztrip/ui';
import { Link, Outlet } from 'react-router';
import { AuthProvider } from './auth/AuthProvider';

function RouterLink({ to, ...rest }: LinkProps) {
  return <Link to={to} {...rest} />;
}

export function Root() {
  return (
    <UiProvider link={RouterLink}>
      <ToastProvider>
        <AuthProvider>
          <Outlet />
        </AuthProvider>
      </ToastProvider>
    </UiProvider>
  );
}
