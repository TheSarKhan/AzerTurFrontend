import { Alert, Button, Field, FormStack, Input, Logo, PasswordInput } from '@aztrip/ui';
import { errorMessage } from '@aztrip/api';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { api, A } from '../lib/api';
import { passwordProblem } from '../lib/password';

function AuthLayout({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col px-4 py-8 sm:px-10">
      <Logo />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
        <h1 className="type-p-title text-fg">{title}</h1>
        {description && <p className="type-p-body mt-2 text-fg-2">{description}</p>}
        <div className="mt-8">{children}</div>
        <p className="type-p-body mt-6"><Link to="/login" className="font-semibold text-primary hover:underline">Girişə qayıt</Link></p>
      </div>
    </div>
  );
}

function useRequest(fn: () => Promise<unknown>) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e?: FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await fn();
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return { busy, done, error, submit };
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const r = useRequest(() => api.post(`${A}/auth/forgot-password`, { email: email.trim() }));
  return (
    <AuthLayout title="Parolun bərpası" description="E-poçtunuza parolu yeniləmək üçün keçid göndərəcəyik.">
      {r.done ? (
        <Alert tone="success" title="Məktub göndərildi">Bu ünvanla hesab varsa, keçid gələcək. Keçid 15 dəqiqə etibarlıdır.</Alert>
      ) : (
        <form onSubmit={r.submit} noValidate>
          <FormStack>
            {r.error && <Alert tone="danger">{r.error}</Alert>}
            <Field label="E-poçt" required><Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus /></Field>
            <Button type="submit" size="lg" loading={r.busy} disabled={!email.trim()} fullWidth>Keçid göndər</Button>
          </FormStack>
        </form>
      )}
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const problem = password ? passwordProblem(password) : undefined;
  const r = useRequest(() => api.post(`${A}/auth/reset-password`, { token, password }));
  return (
    <AuthLayout title="Yeni parol">
      {!token ? (
        <Alert tone="danger" title="Keçid etibarsızdır">E-poçtdakı keçidi yenidən açın.</Alert>
      ) : r.done ? (
        <Alert tone="success" title="Parol yeniləndi">İndi yeni parolla daxil ola bilərsiniz.</Alert>
      ) : (
        <form onSubmit={r.submit} noValidate>
          <FormStack>
            {r.error && <Alert tone="danger">{r.error}</Alert>}
            <Field label="Yeni parol" required error={problem} helper="Ən azı 8 simvol, hərf və rəqəm"><PasswordInput autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus /></Field>
            <Button type="submit" size="lg" loading={r.busy} disabled={!password || Boolean(problem)} fullWidth>Parolu yenilə</Button>
          </FormStack>
        </form>
      )}
    </AuthLayout>
  );
}

export function AcceptInvitePage() {
  const { acceptInvite } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [password, setPassword] = useState('');
  const problem = password ? passwordProblem(password) : undefined;
  const r = useRequest(async () => {
    await acceptInvite(token, password);
    nav('/', { replace: true });
  });
  return (
    <AuthLayout title="Dəvəti qəbul edin" description="Hesabı aktivləşdirmək üçün parol təyin edin.">
      {!token ? (
        <Alert tone="danger" title="Dəvət etibarsızdır">E-poçtdakı keçidi yenidən açın.</Alert>
      ) : (
        <form onSubmit={r.submit} noValidate>
          <FormStack>
            {r.error && <Alert tone="danger">{r.error}</Alert>}
            <Field label="Parol" required error={problem} helper="Ən azı 8 simvol, hərf və rəqəm"><PasswordInput autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus /></Field>
            <Button type="submit" size="lg" loading={r.busy} disabled={!password || Boolean(problem)} fullWidth>Aktivləşdir və daxil ol</Button>
          </FormStack>
        </form>
      )}
    </AuthLayout>
  );
}

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [state, setState] = useState<'working' | 'ok' | 'failed'>('working');
  useEffect(() => {
    if (!token) return setState('failed');
    api.post(`${A}/auth/verify-email`, { token }).then(() => setState('ok'), () => setState('failed'));
  }, [token]);
  return (
    <AuthLayout title="E-poçtun təsdiqi">
      {state === 'working' && <p className="type-p-body text-fg-2">Yoxlanılır…</p>}
      {state === 'ok' && <Alert tone="success" title="E-poçt təsdiqləndi" />}
      {state === 'failed' && <Alert tone="danger" title="Keçid etibarsızdır">Keçidin müddəti bitib və ya artıq istifadə olunub.</Alert>}
    </AuthLayout>
  );
}
