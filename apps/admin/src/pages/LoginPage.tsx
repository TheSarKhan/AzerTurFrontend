import { Alert, Button, Field, FormStack, Input, Logo, PasswordInput } from '@aztrip/ui';
import { errorMessage, isApiError } from '@aztrip/api';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider';

export function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from ?? '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfa, setMfa] = useState('');
  const [needMfa, setNeedMfa] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login({ email: email.trim(), password, mfaCode: needMfa ? mfa.trim() : undefined });
      nav(from, { replace: true });
    } catch (err) {
      if (isApiError(err) && err.code === 'MFA_REQUIRED') setNeedMfa(true);
      // the server's sentence also mentions confirming a new sign-up, which does not exist for the team
      else setError(isApiError(err) && err.code === 'INVALID_CREDENTIALS' ? 'E-poçt və ya parol yanlışdır' : errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col px-4 py-8 sm:px-10">
      <Logo />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
        <p className="type-label mb-2 text-primary">Platforma admini</p>
        <h1 className="type-p-title text-fg">Daxil ol</h1>
        <p className="type-p-body mt-2 text-fg-2">Yalnız AzTrip komandası üçün.</p>
        <form onSubmit={submit} noValidate className="mt-8">
          <FormStack>
            {error && <Alert tone="danger">{error}</Alert>}
            <Field label="E-poçt" required><Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus /></Field>
            <Field label="Parol" required><PasswordInput autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            {needMfa && <Field label="Doğrulama kodu" helper="Authenticator tətbiqindəki 6 rəqəmli kod" required><Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={mfa} onChange={(e) => setMfa(e.target.value)} autoFocus /></Field>}
            <Button type="submit" size="lg" loading={busy} fullWidth>Daxil ol</Button>
          </FormStack>
        </form>
        <p className="type-p-body mt-6"><Link to="/forgot-password" className="font-semibold text-primary hover:underline">Parolu unutmusunuz?</Link></p>
      </div>
    </div>
  );
}
