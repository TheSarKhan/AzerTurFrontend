import { useQuery } from '@tanstack/react-query';
import { Facts } from '../components/Facts';
import { LOGOUT_FAILED } from '@aztrip/api';
import { Bell, Building2, CalendarCheck, CalendarDays, ChevronRight, Headset, Heart, LogOut, Send, Ticket, UserRound } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { SignInGate } from '../components/AuthDialog';
import { ConfirmEmail } from '../components/ConfirmEmail';
import { Notifications, useUnread } from '../components/AccountNotifications';
import { AccountProfile, Avatar } from '../components/AccountProfile';
import { MyRequests } from '../components/AccountRequests';
import { TourGrid } from '../components/TourCard';
import { Skeleton, useTitle } from '../components/ui';
import { api, ME, P } from '../lib/api';
import { useFavorites } from '../lib/favorites';
import { BOOKING_STATUS, dateLong, money } from '../lib/format';
import type { MyBooking, Page, TourCardData } from '../lib/types';
import '../styles/account.css';

type View = 'bookings' | 'saved' | 'requests' | 'notifications' | 'profile';

const FILTERS: { key: string; label: string; statuses?: string[] }[] = [
  { key: '', label: 'Hamısı' },
  { key: 'waiting', label: 'Təsdiq gözləyən', statuses: ['NEW', 'PENDING_CONFIRMATION'] },
  { key: 'upcoming', label: 'Qarşıdakı', statuses: ['CONFIRMED', 'IN_PROGRESS'] },
  { key: 'past', label: 'Tarixçə', statuses: ['COMPLETED', 'CANCELLED', 'REJECTED', 'EXPIRED'] },
];
const TONE: Record<string, string> = {
  NEW: 'warn', PENDING_CONFIRMATION: 'warn', CONFIRMED: 'good', IN_PROGRESS: 'good', COMPLETED: 'good', CANCELLED: 'bad', REJECTED: 'bad', EXPIRED: 'bad',
};
const MONTHS = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek'];

const link = (view: View, filter = '') => (view === 'bookings' ? `/account${filter ? `?filter=${filter}` : ''}` : `/account?view=${view}`);

function Signed() {
  const { me, logout } = useAuth();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const asked = sp.get('view');
  const view: View = asked === 'saved' || asked === 'requests' || asked === 'notifications' || asked === 'profile' ? asked : 'bookings';
  const filter = FILTERS.find((f) => f.key === (sp.get('filter') ?? '')) ?? FILTERS[0]!;
  const { saved } = useFavorites();
  const favorites = Object.values(saved);
  const bookings = useQuery({ queryKey: ['me', 'bookings'], queryFn: () => api.get<Page<MyBooking>>(`${ME}/bookings`, { size: 100 }) });
  const unread = useUnread();
  const [leaving, setLeaving] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const name = me?.user.fullName ?? '';
  const all = bookings.data?.items ?? [];
  const inFilter = (f: (typeof FILTERS)[number]) => all.filter((b) => !f.statuses || f.statuses.includes(b.status));

  async function leave() {
    setLeaving(true);
    setLogoutError(null);
    try {
      await logout();
      nav('/');
    } catch {
      setLogoutError(LOGOUT_FAILED);
      setLeaving(false);
    }
  }
  const top = (to: string, icon: ReactNode, label: string, state = '', count?: number) => (
    <Link className={'me-item ' + state} to={to} aria-current={state === 'active' ? 'page' : undefined}>
      {icon}
      <span>{label}</span>
      {!!count && <b>{count}</b>}
    </Link>
  );

  return (
    <div className="me-wrap">
      <aside className="me-side">
        <div className="me-card me-who">
          <Avatar />
          <strong>{name || me?.user.email}</strong>
        </div>
        <nav className="me-card me-nav" aria-label="Hesab menyusu">
          {top(link('bookings'), <CalendarCheck size={19} />, 'Rezervasiyalarım', view === 'bookings' ? 'current' : '', all.length)}
          <div className="me-sub me-filters">
            {FILTERS.map((f) => (
              <Link key={f.key} to={link('bookings', f.key)} className={view === 'bookings' && filter === f ? 'active' : ''}>{f.label}</Link>
            ))}
          </div>
          {top(link('saved'), <Heart size={19} />, 'Seçilmişlər', view === 'saved' ? 'active' : '', favorites.length)}
          {top(link('requests'), <Send size={19} />, 'Sorğularım', view === 'requests' ? 'active' : '')}
          {top(link('notifications'), <Bell size={19} />, 'Bildirişlər', view === 'notifications' ? 'active' : '', unread)}
          <p className="me-item me-label"><UserRound size={19} /><span>Hesab</span></p>
          <div className="me-sub">
            <Link to={link('profile')} className={view === 'profile' ? 'active' : ''} aria-current={view === 'profile' ? 'page' : undefined}><UserRound size={19} aria-hidden="true" />Profil</Link>
          </div>
          {top('/contact', <Headset size={19} />, 'Müştəri dəstəyi')}
          <button type="button" className="me-item me-out" disabled={leaving} onClick={leave}><LogOut size={19} /><span>{leaving ? 'Çıxılır...' : 'Çıxış'}</span></button>
          {logoutError && <p className="flow-error" role="alert">{logoutError}</p>}
        </nav>
      </aside>

      <div className="me-main">
        {me && !me.user.emailVerified && <ConfirmEmail card />}
        {view === 'bookings' && (
          <>
            {!name && (
              <Link className="me-card me-complete" to={link('profile')}>
                <span><strong>Profilini tamamla</strong>Adını və telefonunu əlavə et, rezervasiya zamanı özü doldurulsun.</span>
                <ChevronRight size={20} />
              </Link>
            )}
            <div className="me-head">
              <h2>Rezervasiyalarım</h2>
              <select aria-label="Rezervasiyaları süz" value={filter.key} onChange={(e) => nav(link('bookings', e.target.value))}>
                {FILTERS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
              </select>
            </div>
            <Loading query={bookings}>
              {inFilter(filter).length > 0 ? (
                <ul className="me-list">
                  {inFilter(filter).map((b) => <Booking key={b.id} b={b} />)}
                </ul>
              ) : filter.key ? (
                <Nothing image="empty-search" title="Bu bölmədə rezervasiya yoxdur" text="Digər rezervasiyalarına “Hamısı” bölməsindən baxa bilərsən." to={link('bookings')} action="Hamısını göstər" />
              ) : (
                <Nothing image="empty-bookings" title="Çamadan hazırdır, bəs istiqamət?" text="Hələ rezervasiyan yoxdur. Bəyəndiyin turu seç, rezervasiyan burada görünəcək." to="/tours" action="Tur tap" />
              )}
            </Loading>
            <Recommended />
          </>
        )}

        {view === 'saved' && (
          <>
            <div className="me-head"><h2>Seçilmişlər</h2></div>
            {favorites.length > 0 ? <TourGrid items={favorites} /> : <Nothing image="empty-favorites" title="Ürəyindən keçənləri saxla" text="Turun üstündəki ürək işarəsinə toxun, o burada yığılsın." to="/tours" action="Turlara bax" />}
          </>
        )}

        {view === 'requests' && <MyRequests />}

        {view === 'notifications' && <Notifications />}

        {view === 'profile' && <AccountProfile />}
      </div>
    </div>
  );
}

function Booking({ b }: { b: MyBooking }) {
  const [, month, day] = (b.serviceDate ?? '').split('-');
  return (
    <li>
      <Link className="me-card me-trip" to={`/account/bookings/${b.id}`}>
        <span className="me-date">
          {day ? <><b>{Number(day)}</b>{MONTHS[Number(month) - 1]}</> : <CalendarCheck size={24} />}
        </span>
        <span className="me-trip-info">
          <strong>{b.serviceTitle}</strong>
          <small><Facts items={[[Building2, b.companyName], [CalendarDays, b.serviceDate ? dateLong(b.serviceDate) : ''], [Ticket, b.code]]} /></small>
          <span className={`pill ${TONE[b.status] ?? ''}`}>{BOOKING_STATUS[b.status] ?? b.status}</span>
        </span>
        <strong className="me-trip-side">{money(b.total, b.currency)}</strong>
        <ChevronRight className="me-chevron" size={20} />
      </Link>
    </li>
  );
}

export function Loading({ query, children }: { query: { isLoading: boolean; isError: boolean; refetch: () => unknown }; children: ReactNode }) {
  if (query.isLoading) return <Skeleton style={{ height: 110 }} />;
  if (query.isError)
    return (
      <div className="me-card me-error">
        Məlumat yüklənmədi. <button type="button" onClick={() => void query.refetch()}>Yenidən cəhd et</button>
      </div>
    );
  return <>{children}</>;
}

export function Nothing({ image, title, text, to, action }: { image: string; title: string; text: string; to: string; action: string }) {
  return (
    <div className="me-card me-nothing">
      <img src={`/illustrations/${image}.webp`} alt="" />
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
        <Link className="me-button" to={to}>{action}</Link>
      </div>
    </div>
  );
}

function Recommended() {
  const tours = useQuery({ queryKey: ['account', 'tours'], queryFn: () => api.get<Page<TourCardData>>(`${P}/tours`, { size: 4 }) });
  if (!tours.data?.items.length) return null;
  return (
    <section>
      <div className="me-head">
        <h2>Bəlkə bunlar xoşuna gələr</h2>
        <Link className="me-more" to="/tours">Hamısı <ChevronRight size={16} /></Link>
      </div>
      <TourGrid items={tours.data.items} />
    </section>
  );
}

export function AccountPage() {
  const { status } = useAuth();
  const [sp] = useSearchParams();
  useTitle('Hesabım');
  // only same-site paths: "next" must never send someone to another website
  const next = sp.get('next');
  if (status === 'authenticated' && next && next.startsWith('/') && !next.startsWith('//')) return <Navigate to={next} replace />;
  if (status === 'anonymous') return <SignInGate title="Hesabım" text="Rezervasiyalarını görmək üçün daxil ol." mode={sp.get('mode') === 'register' ? 'register' : 'login'} />;
  return (
    <main className="me-page">
      {status === 'loading' ? <div className="me-wrap me-wait"><Skeleton style={{ height: 320 }} /></div> : <Signed />}
    </main>
  );
}
