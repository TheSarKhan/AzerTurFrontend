import { EMAIL_HINT, emailIssue, errorMessage, isApiError } from '@aztrip/api';
import { Logo } from '@aztrip/brand';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { closeAuth, openAuth, useAuthRequest, type AuthRequest } from '../lib/authDialog';
import { fieldErrors } from '../lib/form';
import { ResendLetter } from './ConfirmEmail';
import { GoogleButton } from './GoogleButton';
import '../styles/auth-dialog.css';

/** One window for sign-in and registration, for customers and companies alike. It never says whether an address is taken. */
export function AuthDialog() {
  const request = useAuthRequest();
  const { status } = useAuth();
  const { pathname } = useLocation();
  // leaving the page (back button, a link inside the window) closes it
  useEffect(() => closeAuth, [pathname]);
  if (!request || (status === 'authenticated' && !request.switching)) return null;
  return <Window request={request} />;
}

type Step = 'login' | 'register' | 'code' | 'sent';

function Window({ request }: { request: AuthRequest }) {
  const { signIn, register, loginWithGoogle } = useAuth();
  const nav = useNavigate();
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState<Step>(request.mode === 'register' ? 'register' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null; code?: string | null; form?: string | null }>({});
  // a refused sign-in may be an account still waiting for its confirmation letter
  const [refused, setRefused] = useState(false);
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
    setErrors({});
    setRefused(false);
  };
  const done = () => {
    closeAuth();
    if (request.next) nav(request.next);
  };

  async function google(credential: string) {
    setErrors({});
    try {
      if (!(await loginWithGoogle(credential))) done();
    } catch (err) {
      setErrors({ form: errorMessage(err) });
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const address = email.trim();
    const local: typeof errors = {};
    if (step === 'code') {
      if (!/^\d{6}$/.test(code.trim())) local.code = '6 rəqəmli kodu yaz';
    } else {
      if (!address) local.email = 'E-poçtunu yaz';
      else if (emailIssue(address)) local.email = EMAIL_HINT;
      if (!password) local.password = 'Parolu yaz';
      else if (step === 'register' && (password.length < 8 || !/\p{L}/u.test(password) || !/\d/.test(password))) local.password = 'Ən azı 8 simvol, həm hərf, həm rəqəm olmalıdır';
    }
    setErrors(local);
    setRefused(false);
    if (Object.keys(local).length) return;
    setBusy(true);
    let leaving = false;
    try {
      if (step === 'register') {
        await register({ email: address, password });
        go('sent');
      } else {
        leaving = await signIn(address, password, step === 'code' ? code.trim() : undefined);
        if (!leaving) done();
      }
    } catch (err) {
      if (isApiError(err) && err.code === 'MFA_REQUIRED') {
        setStep('code');
        setErrors({});
      } else if (isApiError(err) && err.code === 'INVALID_CREDENTIALS') {
        setRefused(true);
        setErrors({ form: 'E-poçt və ya parol yanlışdır. Yeni qeydiyyatdan keçmisənsə, əvvəlcə e-poçtunu təsdiqlə.' });
      } else {
        const fields = fieldErrors(err);
        setErrors(fields.email || fields.password ? fields : { form: Object.values(fields)[0] ?? errorMessage(err) });
      }
    } finally {
      if (!leaving) setBusy(false);
    }
  }

  const title = { login: 'Daxil ol', register: 'Qeydiyyatdan keç', code: 'Doğrulama kodu', sent: 'E-poçtunu yoxla' }[step];
  const problem = (text?: string | null) => text && <span className="auth-error" role="alert">{text}</span>;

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
          {step === 'sent' ? (
            <>
              <p className="auth-lead"><strong>{email.trim()}</strong> ünvanına məktub göndərdik. İçindəki keçidə toxunub hesabını təsdiqlə, sonra daxil ol.</p>
              <p className="auth-lead">Bu e-poçtla əvvəldən hesabın varsa, məktubda necə daxil olacağını yazdıq.</p>
              <button type="button" className="auth-submit" onClick={() => go('login')}>Daxil ol</button>
              <div className="auth-toggle"><ResendLetter email={email.trim()} label="Məktub gəlmədi? Yenidən göndər" /></div>
            </>
          ) : (
            <>
              <p className="auth-lead">{step === 'code' ? <strong>{email.trim()}</strong> : request.reason ?? (step === 'register' ? 'E-poçt və parol kifayətdir.' : 'E-poçt və parolunu yaz.')}</p>
              <form onSubmit={submit} noValidate>
                {step === 'code' ? (
                  <label key="code">
                    Doğrulama tətbiqindəki 6 rəqəmli kod
                    <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} aria-invalid={!!errors.code} autoFocus />
                    {problem(errors.code)}
                  </label>
                ) : (
                  <>
                    <label>
                      E-poçt
                      <input type="email" name="email" autoComplete="username" placeholder="ad@mail.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} autoFocus />
                      {problem(errors.email)}
                    </label>
                    <label key={step}>
                      Parol
                      <span className="auth-password">
                        <input type={show ? 'text' : 'password'} name="password" autoComplete={step === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errors.password} />
                        <button type="button" className="auth-text" onClick={() => setShow(!show)}>{show ? 'Gizlət' : 'Göstər'}</button>
                      </span>
                      {problem(errors.password)}
                    </label>
                    {step === 'register' && !errors.password && <p className="auth-hint">Ən azı 8 simvol, hərf və rəqəm.</p>}
                  </>
                )}
                {errors.form && <p className="auth-error" role="alert">{errors.form}</p>}
                {refused && <ResendLetter email={email.trim()} company label="Təsdiq məktubunu yenidən göndər" />}
                <button className="auth-submit" disabled={busy}>{busy ? 'Gözlə...' : step === 'register' ? 'Hesab yarat' : 'Daxil ol'}</button>
              </form>
              {step === 'login' && <Link className="auth-forgot" to="/forgot-password" onClick={closeAuth}>Şifrəni unutdum</Link>}
              {step !== 'code' && <GoogleButton onCredential={google} />}
              <p className="auth-toggle">
                {step === 'register' ? 'Artıq hesabın var?' : step === 'login' ? 'Hesabın yoxdur?' : ''}{' '}
                <button type="button" className="auth-text" onClick={() => go(step === 'login' ? 'register' : 'login')}>{step === 'login' ? 'Qeydiyyatdan keç' : step === 'register' ? 'Daxil ol' : 'Geri qayıt'}</button>
              </p>
              <p className="auth-terms">
                Davam etməklə <Link to="/legal/terms" onClick={closeAuth}>İstifadə şərtləri</Link> və <Link to="/legal/privacy" onClick={closeAuth}>Məxfilik siyasəti</Link> ilə razılaşırsan.
              </p>
            </>
          )}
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
