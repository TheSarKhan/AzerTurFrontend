import { useMutation, useQuery } from '@tanstack/react-query';
import { EMAIL_HINT, LOGOUT_FAILED, emailIssue, errorMessage, isApiError } from '@aztrip/api';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { Crumb, Empty, Skeleton, useTitle } from '../components/ui';
import { api, AUTH, ME } from '../lib/api';
import { fieldErrors, phoneIssue } from '../lib/form';
import { BOOKING_STATUS, REQUEST_STATUS, dateLong, money } from '../lib/format';
import type { MyBooking, MyRequest, Page } from '../lib/types';

function AuthForms() {
  const { login, register } = useAuth();
  const [sp, setSp] = useSearchParams();
  const signup = sp.get('mode') === 'register';
  const [f, setF] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!f.email.trim()) local.email = 'E-poçt tələb olunur';
    else if (emailIssue(f.email)) local.email = EMAIL_HINT;
    if (!f.password) local.password = 'Parol tələb olunur';
    if (signup) {
      if (!f.fullName.trim()) local.fullName = 'Ad tələb olunur';
      if (f.password && f.password.length < 8) local.password = 'Parol ən azı 8 simvol olmalıdır';
      if (f.phone && phoneIssue(f.phone)) local.phone = 'Telefon nömrəsi düzgün deyil';
    }
    setErrors(local);
    setFailure(null);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      if (signup) await register({ email: f.email.trim(), password: f.password, fullName: f.fullName.trim(), phone: f.phone.trim() || undefined });
      else await login(f.email.trim(), f.password);
    } catch (err) {
      const fe = fieldErrors(err);
      setErrors(fe);
      setFailure(Object.keys(fe).length ? null : isApiError(err) && err.status === 401 ? 'E-poçt və ya parol düzgün deyil' : errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  const err = (k: string) => errors[k] && <span className="form-error">{errors[k]}</span>;
  return (
    <div className="auth-card">
      <h1>{signup ? 'Qeydiyyat' : 'Giriş'}</h1>
      <p>{signup ? 'Hesab açaraq rezervasiya et, rezervasiyalarını və sorğularını bir yerdə izlə.' : 'Rezervasiya etmək və izləmək üçün daxil ol.'}</p>
      <form onSubmit={submit} noValidate>
        {signup && <label>Ad və soyad<input value={f.fullName} onChange={set('fullName')} autoComplete="name" />{err('fullName')}</label>}
        <label>E-poçt<input type="email" value={f.email} onChange={set('email')} autoComplete="email" />{err('email')}</label>
        {signup && <label>Telefon (istəyə görə)<input type="tel" value={f.phone} onChange={set('phone')} placeholder="+994 50 123 45 67" autoComplete="tel" />{err('phone')}</label>}
        <label>Parol<input type="password" value={f.password} onChange={set('password')} autoComplete={signup ? 'new-password' : 'current-password'} />{err('password')}</label>
        {failure && <p className="flow-error" role="alert">{failure}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Gözləyin...' : signup ? 'Qeydiyyatdan keç' : 'Daxil ol'}</button>
      </form>
      {!signup && <p className="auth-switch"><Link to="/forgot-password" style={{ color: '#c2410c', fontWeight: 700 }}>Şifrəni unutdum</Link></p>}
      <p className="auth-switch">
        {signup ? 'Artıq hesabın var? ' : 'Hesabın yoxdur? '}
        <button onClick={() => { const n = new URLSearchParams(sp); if (signup) n.delete('mode'); else n.set('mode', 'register'); setSp(n, { replace: true }); }}>{signup ? 'Daxil ol' : 'Qeydiyyatdan keç'}</button>
      </p>
      {sp.get('next') && <p className="help-line" style={{ marginTop: 10 }}>Rezervasiya sorğusu göndərmək üçün daxil olun və ya hesab yaradın. Seçimləriniz saxlanılıb.</p>}
    </div>
  );
}

function Signed() {
  const { me, logout, reload } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const bookings = useQuery({ queryKey: ['me', 'bookings'], queryFn: () => api.get<Page<MyBooking>>(`${ME}/bookings`, { size: 20 }) });
  const requests = useQuery({ queryKey: ['me', 'requests'], queryFn: () => api.get<Page<MyRequest>>(`${ME}/travel-requests`, { size: 20 }) });
  const [p, setP] = useState({ fullName: me?.user.fullName ?? '', phone: me?.user.phone ?? '' });
  const [pErr, setPErr] = useState<Record<string, string>>({});
  const save = useMutation({
    mutationFn: () => api.put(`${AUTH}/profile`, { fullName: p.fullName.trim(), phone: p.phone.trim() || undefined }),
    onSuccess: () => reload(),
    onError: (e) => setPErr(fieldErrors(e)),
  });
  return (
    <>
      <div className="extra-heading"><h1>Hesabım</h1><p>{me?.user.fullName}, {me?.user.email}</p></div>

      <section className="account-section">
        <h2>Rezervasiyalarım</h2>
        {bookings.isLoading ? <Skeleton style={{ height: 70 }} /> : bookings.data && bookings.data.items.length > 0 ? (
          <div className="account-list">
            {bookings.data.items.map((b) => (
              <div className="account-row" key={b.id}>
                <div><strong>{b.serviceTitle}</strong><span>{b.code} / {b.companyName}{b.serviceDate ? ` / ${dateLong(b.serviceDate)}` : ''}</span></div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><span className="pill">{BOOKING_STATUS[b.status] ?? b.status}</span><strong>{money(b.total, b.currency)}</strong><Link className="outline" to={`/account/bookings/${b.id}`}>Bax</Link></div>
              </div>
            ))}
          </div>
        ) : <Empty image="empty-bookings" title="Hələ rezervasiya yoxdur" copy="Rezervasiya etdikdə burada görünəcək." to="/tours" action="Turları kəşf et" />}
      </section>

      <section className="account-section">
        <h2>Səyahət sorğularım</h2>
        {requests.isLoading ? <Skeleton style={{ height: 70 }} /> : requests.data && requests.data.items.length > 0 ? (
          <div className="account-list">
            {requests.data.items.map((r) => (
              <div className="account-row" key={r.id}>
                <div><strong>{r.category}{r.destination ? `: ${r.destination}` : ''}</strong><span>{r.code} / {r.offers} təklif / {dateLong(r.createdAt)}</span></div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><span className="pill">{REQUEST_STATUS[r.status] ?? r.status}</span><Link className="outline" to={`/account/requests/${r.id}`}>Təkliflərə bax</Link></div>
              </div>
            ))}
          </div>
        ) : <Empty image="empty-search" title="Hələ sorğu yoxdur" copy="Uyğun tur tapmadıqda səyahət sorğusu yarat." to="/travel-request" action="Sorğu yarat" />}
      </section>

      <section className="account-section">
        <h2>Profil</h2>
        <form className="request-form" onSubmit={(e) => { e.preventDefault(); setPErr({}); save.mutate(); }}>
          <div className="form-columns">
            <label>Ad və soyad<input value={p.fullName} onChange={(e) => setP({ ...p, fullName: e.target.value })} required />{pErr.fullName && <span className="form-error">{pErr.fullName}</span>}</label>
            <label>Telefon<input type="tel" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} />{pErr.phone && <span className="form-error">{pErr.phone}</span>}</label>
          </div>
          {save.isSuccess && <p className="help-line">Dəyişikliklər saxlanıldı.</p>}
          {logoutError && <p className="flow-error" role="alert">{logoutError}</p>}
          <div className="inline-actions">
            <button className="primary" disabled={save.isPending}>Saxla</button>
            <Link className="outline" to="/favorites">Seçilmişlərə bax</Link>
            <button type="button" className="text-button" disabled={leaving} onClick={async () => { setLeaving(true); setLogoutError(null); try { await logout(); } catch { setLogoutError(LOGOUT_FAILED); setLeaving(false); } }}>{leaving ? 'Çıxılır...' : 'Çıxış'}</button>
          </div>
        </form>
      </section>
    </>
  );
}

export function AccountPage() {
  useTitle('Hesabım');
  const { status } = useAuth();
  const [sp] = useSearchParams();
  // only same-site paths: "next" must never send someone to another website
  const next = sp.get('next');
  if (status === 'authenticated' && next && next.startsWith('/') && !next.startsWith('//')) return <Navigate to={next} replace />;
  return (
    <main className="shell page-content">
      <Crumb items={[['Hesabım']]} />
      {status === 'loading' ? <Skeleton style={{ height: 240 }} /> : status === 'authenticated' ? <Signed /> : <AuthForms />}
    </main>
  );
}
