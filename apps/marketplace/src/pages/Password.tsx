import { useMutation } from '@tanstack/react-query';
import { EMAIL_HINT, emailIssue, errorMessage } from '@aztrip/api';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Crumb, useTitle } from '../components/ui';
import { openAuth } from '../lib/authDialog';
import { api, AUTH } from '../lib/api';
import { fieldErrors } from '../lib/form';

export function ForgotPasswordPage() {
  useTitle('Şifrəni unutdum');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const send = useMutation({ mutationFn: () => api.post(`${AUTH}/forgot-password`, { email: email.trim() }) });
  function submit(e: FormEvent) {
    e.preventDefault();
    const issue = !email.trim() ? 'E-poçt tələb olunur' : emailIssue(email) ? EMAIL_HINT : null;
    setError(issue);
    if (!issue) send.mutate();
  }
  return (
    <main className="shell page-content">
      <Crumb items={[['Hesabım', '/account'], ['Şifrəni unutdum']]} />
      <div className="auth-card">
        <h1>Şifrəni unutdum</h1>
        {send.isSuccess ? (
          <>
            {/* the same answer whether or not the account exists, so addresses cannot be probed */}
            <p>Bu e-poçtla hesab mövcuddursa, parolu yeniləmək üçün keçid göndərildi. Keçid 15 dəqiqə etibarlıdır və bir dəfə istifadə olunur.</p>
            <p className="auth-switch"><Link to="/account" style={{ color: '#c2410c', fontWeight: 700 }}>Girişə qayıt</Link></p>
          </>
        ) : (
          <>
            <p>Hesabınızın e-poçtunu yazın, parolu yeniləmək üçün keçid göndərək.</p>
            <form onSubmit={submit} noValidate>
              <label>E-poçt<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />{error && <span className="form-error">{error}</span>}</label>
              {send.isError && <p className="flow-error" role="alert">{errorMessage(send.error)}</p>}
              <button className="primary" disabled={send.isPending}>{send.isPending ? 'Göndərilir...' : 'Keçid göndər'}</button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}

export function ResetPasswordPage() {
  useTitle('Yeni parol');
  const [sp] = useSearchParams();
  const token = sp.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useMutation({ mutationFn: () => api.post(`${AUTH}/reset-password`, { token, password }), onError: (e) => setErrors(fieldErrors(e)) });
  function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (password.length < 8) local.password = 'Parol ən azı 8 simvol olmalıdır';
    if (password !== again) local.again = 'Parollar eyni deyil';
    setErrors(local);
    if (Object.keys(local).length === 0) save.mutate();
  }
  return (
    <main className="shell page-content">
      <Crumb items={[['Hesabım', '/account'], ['Yeni parol']]} />
      <div className="auth-card">
        <h1>Yeni parol</h1>
        {!token ? (
          <p>Keçid natamamdır. <Link to="/forgot-password" style={{ textDecoration: 'underline' }}>Yeni keçid istəyin</Link>.</p>
        ) : save.isSuccess ? (
          <>
            <p>Parol yeniləndi. Yeni parolla daxil ola bilərsiniz.</p>
            <p className="auth-switch"><Link to="/account" style={{ color: '#c2410c', fontWeight: 700 }}>Daxil ol</Link></p>
          </>
        ) : (
          <form onSubmit={submit} noValidate>
            <label>Yeni parol<input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />{errors.password && <span className="form-error">{errors.password}</span>}</label>
            <label>Yeni parol (təkrar)<input type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />{errors.again && <span className="form-error">{errors.again}</span>}</label>
            {save.isError && !errors.password && (
              <p className="flow-error" role="alert">{errorMessage(save.error)} <Link to="/forgot-password" style={{ textDecoration: 'underline' }}>Yeni keçid istəyin</Link></p>
            )}
            <button className="primary" disabled={save.isPending}>{save.isPending ? 'Saxlanılır...' : 'Parolu yenilə'}</button>
          </form>
        )}
      </div>
    </main>
  );
}

export function VerifyEmailPage() {
  useTitle('E-poçtun təsdiqi');
  const [sp] = useSearchParams();
  const token = sp.get('token') ?? '';
  const [state, setState] = useState<'working' | 'ok' | 'failed'>(token ? 'working' : 'failed');
  const { status, reload } = useAuth();
  useEffect(() => {
    if (token) api.post(`${AUTH}/verify-email`, { token }).then(() => setState('ok'), () => setState('failed'));
  }, [token]);
  // somebody already signed in sees the change at once
  useEffect(() => {
    if (state === 'ok' && status === 'authenticated') void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, status]);
  return (
    <main className="shell page-content">
      <Crumb items={[['Hesabım', '/account'], ['E-poçtun təsdiqi']]} />
      <div className="auth-card">
        <h1>E-poçtun təsdiqi</h1>
        <p role="status">
          {state === 'working' && 'Yoxlanılır...'}
          {state === 'ok' && 'E-poçt ünvanınız təsdiqləndi.'}
          {state === 'failed' && 'Keçid etibarsızdır: müddəti bitib və ya artıq istifadə olunub.'}
        </p>
        <p className="auth-switch">
          {status === 'anonymous' && state === 'ok'
            ? <button type="button" className="primary" onClick={() => openAuth({ mode: 'login' })}>Daxil ol</button>
            : <Link to="/account" style={{ color: '#c2410c', fontWeight: 700 }}>Hesabıma keç</Link>}
        </p>
      </div>
    </main>
  );
}
