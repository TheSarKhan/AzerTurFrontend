import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Checkbox, Field, FormStack, Illustration, Input, Logo, PasswordInput, Select } from '@aztrip/ui';
import type { ServiceCategory } from '@aztrip/api';
import { errorMessage, isApiError } from '@aztrip/api';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { api, B, P } from '../lib/api';
import { fieldErrors } from '../lib/form';
import { EmailField } from '../components/EmailField';
import { EMAIL_HINT, emailIssue } from '../lib/email';

function AuthLayout({ title, description, children, footer, wide }: { title: string; description?: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="flex flex-col px-4 py-8 sm:px-10">
        <Logo />
        <div className={`mx-auto flex w-full flex-1 flex-col justify-center py-10 ${wide ? 'max-w-xl' : 'max-w-md'}`}>
          <h1 className="type-p-title text-fg">{title}</h1>
          {description && <p className="type-p-body mt-2 text-fg-2">{description}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="type-p-body mt-6 text-fg-2">{footer}</div>}
        </div>
      </div>
      <aside className="hidden items-center justify-center bg-page-alt p-12 lg:flex" aria-hidden="true">
        <div className="max-w-md text-center">
          <Illustration name="onboarding-business" eager className="mx-auto size-80" />
          <p className="type-p-section mt-6 text-fg">Satışları və müştəriləri bir paneldə idarə edin</p>
          <p className="type-p-body mt-2 text-fg-2">Marketplace sorğuları, telefon və sosial şəbəkə müraciətləri eyni yerdə.</p>
        </div>
      </aside>
    </div>
  );
}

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
      else setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Daxil ol" description="Şirkət hesabınızla panelə daxil olun." footer={<>Hesabınız yoxdur? <Link to="/register" className="font-semibold text-primary hover:underline">Şirkəti qeydiyyatdan keçirin</Link></>}>
      <form onSubmit={submit} noValidate>
        <FormStack>
          {error && <Alert tone="danger">{error}</Alert>}
          <Field label="E-poçt" required><Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus /></Field>
          <Field label="Parol" required><PasswordInput autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
          {needMfa && <Field label="Doğrulama kodu" helper="Authenticator tətbiqindəki 6 rəqəmli kod" required><Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={mfa} onChange={(e) => setMfa(e.target.value)} autoFocus /></Field>}
          <Button type="submit" size="lg" loading={busy} fullWidth>Daxil ol</Button>
          <Link to="/forgot-password" className="type-p-body text-center font-semibold text-primary hover:underline">Parolu unutmusunuz?</Link>
        </FormStack>
      </form>
    </AuthLayout>
  );
}

const activityTypes = [['TRAVEL_AGENCY', 'Turizm agentliyi'], ['TOUR_OPERATOR', 'Tur operator'], ['HOTEL', 'Otel'], ['TRANSPORT', 'Nəqliyyat'], ['GUIDE', 'Bələdçi'], ['OTHER', 'Digər']] as const;

export function RegisterPage() {
  const { register } = useAuth();
  const nav = useNavigate();
  const cats = useQuery({ queryKey: ['categories'], queryFn: () => api.get<ServiceCategory[]>(`${P}/reference/categories`), staleTime: 3_600_000 });
  const [f, setF] = useState({ fullName: '', phone: '', email: '', password: '', legalName: '', brandName: '', voen: '', activityType: 'TRAVEL_AGENCY' });
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!f.fullName.trim()) local.fullName = 'Ad və soyad tələb olunur';
    if (!f.phone.trim()) local.phone = 'Telefon tələb olunur';
    if (!f.email.trim() || emailIssue(f.email)) local.email = EMAIL_HINT;
    if (f.password.length < 8 || !/\d/.test(f.password) || !/[A-Za-zƏəİıÖöÜüŞşÇçĞğ]/.test(f.password)) local.password = 'Parol ən azı 8 simvol olmalı, hərf və rəqəm ehtiva etməlidir';
    if (!f.legalName.trim()) local.legalName = 'Rəsmi ad tələb olunur';
    if (!f.brandName.trim()) local.brandName = 'Brend adı tələb olunur';
    if (!/^\d{10}$/.test(f.voen)) local.voen = 'VÖEN 10 rəqəmdən ibarət olmalıdır';
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    setError(null);
    try {
      await register({ ...f, categoryIds });
      nav('/', { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout wide title="Şirkəti qeydiyyatdan keçirin" description="Hesab yaradın, sənədləri yükləyin və yoxlamaya göndərin. Təsdiqdən sonra elanlarınız marketplace-də görünür." footer={<>Artıq hesabınız var? <Link to="/login" className="font-semibold text-primary hover:underline">Daxil olun</Link></>}>
      <form onSubmit={submit} noValidate>
        <FormStack>
          {error && <Alert tone="danger">{error}</Alert>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Ad və soyad" error={errors.fullName} required><Input autoComplete="name" value={f.fullName} onChange={set('fullName')} /></Field>
            <Field label="Telefon" error={errors.phone} required><Input type="tel" autoComplete="tel" placeholder="+994 50 123 45 67" value={f.phone} onChange={set('phone')} /></Field>
            <EmailField value={f.email} onChange={(v) => setF((p) => ({ ...p, email: v }))} error={errors.email} required autoComplete="email" />
            <Field label="Parol" error={errors.password} helper="Ən azı 8 simvol, hərf və rəqəm" required><PasswordInput autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
          </div>
          <div className="grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
            <Field label="Rəsmi ad" error={errors.legalName} required><Input value={f.legalName} onChange={set('legalName')} placeholder="… MMC" /></Field>
            <Field label="Brend adı" error={errors.brandName} required><Input value={f.brandName} onChange={set('brandName')} /></Field>
            <Field label="VÖEN" error={errors.voen} required><Input inputMode="numeric" maxLength={10} value={f.voen} onChange={set('voen')} /></Field>
            <Field label="Fəaliyyət növü"><Select value={f.activityType} onChange={set('activityType')}>{activityTypes.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
          </div>
          <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="type-label mb-3 text-fg">Təklif etdiyiniz xidmətlər</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {cats.data?.map((c) => (
                <Checkbox key={c.id} label={c.nameAz} checked={categoryIds.includes(c.id)} onChange={(e) => setCategoryIds((l) => (e.target.checked ? [...l, c.id] : l.filter((x) => x !== c.id)))} />
              ))}
            </div>
          </fieldset>
          <Button type="submit" size="lg" loading={busy} fullWidth>Qeydiyyatdan keç</Button>
        </FormStack>
      </form>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post(`${B}/auth/forgot-password`, { email: email.trim() });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout title="Parolun bərpası" description="E-poçtunuza parolu yeniləmək üçün keçid göndərəcəyik." footer={<Link to="/login" className="font-semibold text-primary hover:underline">Girişə qayıt</Link>}>
      {sent ? (
        <Alert tone="success" title="Məktub göndərildi">Bu ünvanla hesab varsa, bir neçə dəqiqəyə keçid gələcək. Keçid 2 saat etibarlıdır.</Alert>
      ) : (
        <form onSubmit={submit} noValidate>
          <FormStack>
            {error && <Alert tone="danger">{error}</Alert>}
            <Field label="E-poçt" required><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus /></Field>
            <Button type="submit" size="lg" loading={busy} fullWidth>Keçid göndər</Button>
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
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string>();
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldError(undefined);
    try {
      await api.post(`${B}/auth/reset-password`, { token, password });
      setDone(true);
    } catch (err) {
      setFieldError(fieldErrors(err).password);
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout title="Yeni parol" footer={<Link to="/login" className="font-semibold text-primary hover:underline">Girişə qayıt</Link>}>
      {done ? (
        <Alert tone="success" title="Parol yeniləndi">İndi yeni parolla daxil ola bilərsiniz.</Alert>
      ) : !token ? (
        <Alert tone="danger" title="Keçid etibarsızdır">E-poçtdakı keçidi yenidən açın və ya yeni sorğu göndərin.</Alert>
      ) : (
        <form onSubmit={submit} noValidate>
          <FormStack>
            {error && !fieldError && <Alert tone="danger">{error}</Alert>}
            <Field label="Yeni parol" error={fieldError} helper="Ən azı 8 simvol, hərf və rəqəm" required><PasswordInput autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus /></Field>
            <Button type="submit" size="lg" loading={busy} fullWidth>Parolu yenilə</Button>
          </FormStack>
        </form>
      )}
    </AuthLayout>
  );
}

export function AcceptInvitePage() {
  const { acceptInvite } = useAuth();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const token = params.get('token') ?? '';
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await acceptInvite(token, password, fullName.trim() || undefined);
      nav('/', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout title="Dəvəti qəbul edin" description="Hesabı aktivləşdirmək üçün parol təyin edin.">
      {!token ? (
        <Alert tone="danger" title="Dəvət etibarsızdır">E-poçtdakı keçidi yenidən açın.</Alert>
      ) : (
        <form onSubmit={submit} noValidate>
          <FormStack>
            {error && <Alert tone="danger">{error}</Alert>}
            <Field label="Ad və soyad" helper="Boş buraxsanız dəvətdəki ad qalır"><Input value={fullName} onChange={(e) => setFullName(e.target.value)} /></Field>
            <Field label="Parol" helper="Ən azı 8 simvol, hərf və rəqəm" required><PasswordInput autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            <Button type="submit" size="lg" loading={busy} fullWidth>Aktivləşdir və daxil ol</Button>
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
    api.post(`${B}/auth/verify-email`, { token }).then(() => setState('ok'), () => setState('failed'));
  }, [token]);
  return (
    <AuthLayout title="E-poçtun təsdiqi" footer={<Link to="/" className="font-semibold text-primary hover:underline">Panelə keç</Link>}>
      {state === 'working' && <p className="type-p-body text-fg-2">Yoxlanılır…</p>}
      {state === 'ok' && <Alert tone="success" title="E-poçt təsdiqləndi">İndi şirkət qeydiyyatını yoxlamaya göndərə bilərsiniz.</Alert>}
      {state === 'failed' && <Alert tone="danger" title="Keçid etibarsızdır">Keçidin müddəti bitib və ya artıq istifadə olunub. Paneldən yeni məktub tələb edin.</Alert>}
    </AuthLayout>
  );
}
