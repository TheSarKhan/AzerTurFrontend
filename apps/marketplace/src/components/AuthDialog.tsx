import { EMAIL_HINT, emailIssue, errorMessage, isApiError } from '@aztrip/api';
import { Logo } from '@aztrip/brand';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { api, AUTH } from '../lib/api';
import { closeAuth, openAuth, useAuthRequest, type AuthRequest } from '../lib/authDialog';
import { fieldErrors } from '../lib/form';
import { GoogleButton } from './GoogleButton';
import '../styles/auth-dialog.css';

/** One window for sign-in and registration, for customers and companies alike: the e-mail decides what we ask next. */
export function AuthDialog() {
  const request = useAuthRequest();
  const { status } = useAuth();
  const { pathname } = useLocation();
  // leaving the page (back button, a link inside the window) closes it
  useEffect(() => closeAuth, [pathname]);
  if (!request || (status === 'authenticated' && !request.switching)) return null;
  return <Window request={request} />;
}

type Step = 'email' | 'password' | 'code' | 'create' | 'google';

function Window({ request }: { request: AuthRequest }) {
  const { signIn, register, loginWithGoogle } = useAuth();
  const nav = useNavigate();
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    d?.querySelector<HTMLInputElement>('input:not([hidden])')?.focus();
  }, []);

  const go = (to: Step) => {
    setStep(to);
    setPassword('');
    setCode('');
    setShow(false);
    setError(null);
  };
  const done = () => {
    closeAuth();
    if (request.next) nav(request.next);
  };

  async function google(credential: string) {
    setError(null);
    try {
      await loginWithGoogle(credential);
      done();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const address = email.trim();
    const issue =
      step === 'email'
        ? !address ? 'E-poçtunu yaz' : emailIssue(address) ? EMAIL_HINT : null
        : step === 'code' ? (/^\d{6}$/.test(code.trim()) ? null : '6 rəqəmli kodu yaz')
        : !password ? 'Parolu yaz'
          : step === 'create' && (password.length < 8 || !/\p{L}/u.test(password) || !/\d/.test(password)) ? 'Ən azı 8 simvol, həm hərf, həm rəqəm olmalıdır'
            : null;
    setError(issue);
    if (issue) return;
    setBusy(true);
    let leaving = false;
    try {
      if (step === 'email') {
        const found = await api.post<{ exists: boolean; hasPassword: boolean }>(`${AUTH}/check-email`, { email: address });
        go(!found.exists ? 'create' : found.hasPassword ? 'password' : 'google');
      } else if (step === 'password' || step === 'code') {
        leaving = await signIn(address, password, step === 'code' ? code.trim() : undefined);
        if (!leaving) done();
      } else {
        await register({ email: address, password });
        done();
      }
    } catch (err) {
      if (isApiError(err) && err.code === 'EMAIL_TAKEN') go('password');
      else if (isApiError(err) && err.code === 'MFA_REQUIRED') {
        setStep('code');
        setError(null);
      } else if (step === 'password' && isApiError(err) && err.code === 'INVALID_CREDENTIALS') setError('Parol düzgün deyil');
      else setError(Object.values(fieldErrors(err))[0] ?? errorMessage(err));
    } finally {
      if (!leaving) setBusy(false);
    }
  }

  const title = { email: request.mode === 'register' ? 'Qeydiyyatdan keç' : 'Giriş və ya qeydiyyat', password: 'Parolunu yaz', code: 'Doğrulama kodu', create: 'Parol yarat', google: 'Google ilə daxil ol' }[step];

  return (
    <dialog
      ref={ref}
      className="auth-dialog"
      aria-labelledby="auth-dialog-title"
      onClose={closeAuth}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeAuth(); // a click on the dimmed background
      }}
    >
      <div className="auth-dialog-grid">
        <button type="button" className="auth-close" onClick={closeAuth} aria-label="Bağla">×</button>
        <aside className="auth-art">
          <p className="auth-art-title">Çamadanını aç, yola çıx</p>
          <p className="auth-art-text">Turları rezervasiya et, şirkətlərdən təklif al, bəyəndiklərini yadda saxla.</p>
          <picture>
            <source media="(max-width: 760px)" srcSet="/illustrations/auth-popup-wide.webp" />
            <img src="/illustrations/auth-popup.webp" alt="" />
          </picture>
        </aside>
        <div className="auth-dialog-body">
          <div className="auth-logo"><Logo height={30} /></div>
          <h2 id="auth-dialog-title">{title}</h2>
          {step === 'email' ? (
            <p className="auth-lead">{request.reason ?? 'E-poçtunu yaz, davam edək.'}</p>
          ) : (
            <p className="auth-lead">
              {step === 'create' ? 'Yeni hesab: ' : ''}
              <strong>{email.trim()}</strong>{' '}
              <button type="button" className="auth-text" onClick={() => go('email')}>Dəyiş</button>
            </p>
          )}

          {step === 'google' ? (
            <>
              <p className="auth-lead">Bu hesab Google ilə yaradılıb, parolu yoxdur.</p>
              <GoogleButton onCredential={google} />
              {error && <p className="auth-error" role="alert">{error}</p>}
              <Link className="auth-forgot" to="/forgot-password" onClick={closeAuth}>Parol təyin et</Link>
            </>
          ) : (
            <form onSubmit={submit} noValidate>
              {step === 'email' ? (
                <label key="email">
                  E-poçt
                  <input type="email" name="email" autoComplete="email" placeholder="ad@mail.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} autoFocus />
                </label>
              ) : step === 'code' ? (
                <label key="code">
                  Doğrulama tətbiqindəki 6 rəqəmli kod
                  <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} aria-invalid={!!error} autoFocus />
                </label>
              ) : (
                <>
                  {/* lets password managers pair the password with the address */}
                  <input type="email" autoComplete="username" value={email.trim()} readOnly hidden />
                  <label key={step}>
                    Parol
                    <span className="auth-password">
                      <input type={show ? 'text' : 'password'} name="password" autoComplete={step === 'create' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} autoFocus />
                      <button type="button" className="auth-text" onClick={() => setShow(!show)}>{show ? 'Gizlət' : 'Göstər'}</button>
                    </span>
                  </label>
                  {step === 'create' && !error && <p className="auth-hint">Ən azı 8 simvol, hərf və rəqəm.</p>}
                </>
              )}
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="auth-submit" disabled={busy}>{busy ? 'Gözlə...' : step === 'email' ? 'Davam et' : step === 'create' ? 'Hesab yarat' : 'Daxil ol'}</button>
            </form>
          )}

          {step === 'email' && <GoogleButton onCredential={google} />}
          {step === 'password' && <Link className="auth-forgot" to="/forgot-password" onClick={closeAuth}>Şifrəni unutdum</Link>}
          <p className="auth-terms">
            Davam etməklə <Link to="/legal/terms" onClick={closeAuth}>İstifadə şərtləri</Link> və <Link to="/legal/privacy" onClick={closeAuth}>Məxfilik siyasəti</Link> ilə razılaşırsan.
          </p>
        </div>
      </div>
    </dialog>
  );
}

/** A link to the account that opens the window instead of leaving the page while signed out. */
export function AuthLink({ mode = 'login', onClick, ...props }: Omit<React.ComponentProps<typeof Link>, 'to' | 'onClick'> & { mode?: AuthRequest['mode']; onClick?: () => void }) {
  const { me } = useAuth();
  return (
    <Link
      {...props}
      to={mode === 'register' ? '/account?mode=register' : '/account'}
      onClick={(e) => {
        onClick?.();
        if (me || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        openAuth({ mode });
      }}
    />
  );
}

/** Shown in place of a page that needs an account. Signing in reveals the page, nobody is sent elsewhere. */
export function SignInGate({ title, text, mode = 'login' }: { title: string; text: string; mode?: AuthRequest['mode'] }) {
  useEffect(() => {
    openAuth({ mode, reason: text });
    return closeAuth;
  }, [mode, text]);
  return (
    <main className="shell page-content auth-gate">
      <h1>{title}</h1>
      <p>{text}</p>
      <button type="button" className="auth-submit" onClick={() => openAuth({ mode, reason: text })}>Giriş et / Qeydiyyatdan keç</button>
    </main>
  );
}
