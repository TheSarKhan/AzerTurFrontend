import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppShell, Button, EmptyState, IconButton, Logo, Menu, Popover, Spinner, formatDateTime } from '@aztrip/ui';
import type { Notification, Page } from '@aztrip/api';
import { Bell, Building2, CalendarCheck, FileSpreadsheet, FileText, HelpCircle, Megaphone, ScrollText, Settings, ShieldCheck, SlidersHorizontal, Database, HandCoins, Percent, Wallet, ChevronDown, LayoutDashboard, LifeBuoy, LogOut, MapPinned, MessageSquareQuote, UserCog, UserRound, Users } from 'lucide-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { api, A } from '../lib/api';
import { useOpenNotification } from '../pages/notifications/NotificationsPage';

interface NavDef {
  to: string;
  label: string;
  icon: React.ReactNode;
  permission: string;
  end?: boolean;
  children?: Omit<NavDef, 'permission' | 'children'>[];
}

/** Modules appear here as they are built; each is shown only to admins who may open it. */
const NAV: NavDef[] = [
  { to: '/', label: 'İdarə paneli', icon: <LayoutDashboard />, permission: 'platform.dashboard.view', end: true },
  { to: '/companies', label: 'Şirkətlər', icon: <Building2 />, permission: 'platform.companies.view' },
  { to: '/moderation', label: 'Moderasiya', icon: <MapPinned />, permission: 'platform.listings.view' },
  { to: '/bookings', label: 'Rezervasiyalar', icon: <CalendarCheck />, permission: 'platform.bookings.view' },
  { to: '/customers', label: 'Müştərilər', icon: <Users />, permission: 'platform.customers.view' },
  { to: '/users', label: 'İstifadəçilər', icon: <UserCog />, permission: 'platform.users.view' },
  { to: '/requests', label: 'Səyahət sorğuları', icon: <MessageSquareQuote />, permission: 'platform.requests.view' },
  {
    to: '/finance', label: 'Maliyyə', icon: <Wallet />, permission: 'platform.commission.view',
    children: [
      { to: '/finance/commission', label: 'Komissiya qaydaları', icon: <Percent /> },
      { to: '/finance/records', label: 'Komissiya qeydləri', icon: <HandCoins /> },
      { to: '/finance/settlements', label: 'Hesablaşmalar', icon: <FileSpreadsheet /> },
    ],
  },
  { to: '/support', label: 'Dəstək', icon: <LifeBuoy />, permission: 'platform.support.view' },
  {
    to: '/content', label: 'Məzmun', icon: <FileText />, permission: 'platform.content.manage',
    children: [
      { to: '/content/pages', label: 'Səhifələr', icon: <FileText /> },
      { to: '/content/faq', label: 'FAQ', icon: <HelpCircle /> },
    ],
  },
  { to: '/promotions', label: 'Təbliğ', icon: <Megaphone />, permission: 'platform.premium.manage' },
  {
    to: '/settings', label: 'Parametrlər', icon: <Settings />, permission: 'platform.config.manage',
    children: [
      { to: '/settings/config', label: 'Konfiqurasiya', icon: <SlidersHorizontal /> },
      { to: '/settings/reference', label: 'Arayış məlumatları', icon: <Database /> },
    ],
  },
  {
    to: '/admins', label: 'Adminlər', icon: <ShieldCheck />, permission: 'platform.admins.view',
    children: [
      { to: '/admins', label: 'Adminlər', icon: <Users />, end: true },
      { to: '/admins/roles', label: 'Rollar', icon: <ShieldCheck /> },
    ],
  },
  { to: '/audit', label: 'Audit jurnalı', icon: <ScrollText />, permission: 'platform.audit.view' },
];

function Notifications() {
  const qc = useQueryClient();
  const open = useOpenNotification();
  const unread = useQuery({ queryKey: ['notifications', 'unread'], queryFn: () => api.get<{ unread: number }>(`${A}/notifications/unread-count`), refetchInterval: 60_000 });
  const list = useQuery({ queryKey: ['notifications', 'list'], queryFn: () => api.get<Page<Notification>>(`${A}/notifications`, { size: 10 }), enabled: false });
  const readAll = useMutation({
    mutationFn: () => api.post(`${A}/notifications/read-all`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const count = unread.data?.unread ?? 0;
  return (
    <Popover
      title="Bildirişlər"
      align="end"
      panelClassName="w-[360px] p-0"
      trigger={(t) => (
        <IconButton
          ref={t.ref}
          label={count ? `Bildirişlər, ${count} oxunmamış` : 'Bildirişlər'}
          aria-haspopup="dialog"
          aria-expanded={t['aria-expanded']}
          onClick={() => {
            t.toggle();
            if (!t.open) void list.refetch();
          }}
          className="relative shrink-0"
        >
          <Bell size={20} />
          {count > 0 && <span className="num absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-primary px-1 text-center text-[10px] font-bold leading-4 text-white">{count > 9 ? '9+' : count}</span>}
        </IconButton>
      )}
    >
      {(close) => (
        <div className="-m-4 max-md:m-0">
          <div className="flex items-center justify-between border-b border-line px-4 py-3 max-md:hidden">
            <p className="type-p-card text-fg">Bildirişlər</p>
            <Button variant="tertiary" size="sm" disabled={!count} onClick={() => readAll.mutate()}>Hamısını oxunmuş et</Button>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {list.isFetching && !list.data && <div className="flex justify-center p-6 text-muted"><Spinner label="Yüklənir" /></div>}
            {list.data && list.data.items.length === 0 && <EmptyState compact title="Bildiriş yoxdur" description="Yoxlama gözləyən şirkət, elan və dəstək müraciətləri burada görünəcək." />}
            <ul className="divide-y divide-line">
              {list.data?.items.map((n) => (
                <li key={n.id}>
                  <button type="button" onClick={() => open(n, close)} className="block w-full px-4 py-3 text-left hover:bg-page-alt/60">
                    <p className={`type-p-body ${n.read ? 'text-fg-2' : 'font-semibold text-fg'}`}>{n.title}</p>
                    {n.body && <p className="type-caption mt-0.5 line-clamp-2 text-muted">{n.body}</p>}
                    <p className="type-caption mt-1 text-muted">{formatDateTime(n.createdAt)}</p>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="border-t border-line px-4 py-2.5 text-center"><Link to="/notifications" onClick={close} className="type-p-body font-semibold text-primary hover:underline">Bütün bildirişlər</Link></div>
        </div>
      )}
    </Popover>
  );
}

function AccountMenu() {
  const { me, logout } = useAuth();
  const nav = useNavigate();
  if (!me) return null;
  return (
    <Menu
      label="Hesab menyusu"
      trigger={
        <Button variant="tertiary" iconEnd={<ChevronDown size={16} />} className="max-w-28 sm:max-w-56">
          <span className="truncate">{me.user.fullName}</span>
        </Button>
      }
      items={[
        { label: 'Profil və təhlükəsizlik', icon: <UserRound size={16} />, onSelect: () => nav('/profile') },
        { label: 'Çıxış', icon: <LogOut size={16} />, onSelect: () => void logout(), separatorBefore: true },
      ]}
    />
  );
}

export function AdminShell() {
  const { can } = useAuth();
  const { pathname } = useLocation();
  const items = NAV.filter((n) => can(n.permission)).map(({ permission: _p, ...n }) => n);
  return (
    <AppShell
      brand={<Logo />}
      nav={[{ items }]}
      activePath={pathname}
      topbar={
        <>
          <span className="type-caption mr-2 rounded-full bg-[#FFEDD5] px-2.5 py-1 font-semibold text-[#C2410C]">Platforma admini</span>
          {import.meta.env.VITE_APP_ENV === 'test' && <span className="type-caption mr-2 rounded-full bg-[#FEF3C7] px-2.5 py-1 font-semibold text-[#92400E]">Test mühiti</span>}
          <Notifications />
          <AccountMenu />
        </>
      }
    >
      <Outlet />
    </AppShell>
  );
}
