import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppShell, Button, EmptyState, IconButton, Logo, Menu, Popover, Spinner, formatDateTime } from '@aztrip/ui';
import type { Notification, Page } from '@aztrip/api';
import { Banknote, BarChart3, Bell, Building2, CalendarCheck, ChevronDown, FileText, LayoutDashboard, LogOut, MapPinned, PieChart, ReceiptText, ScanLine, Send, UserRound, UsersRound, Users, Wallet } from 'lucide-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { api, B } from '../lib/api';
import { useOpenNotification } from '../pages/notifications/NotificationsPage';

interface NavDef {
  to: string;
  label: string;
  icon: React.ReactNode;
  permission: string;
  end?: boolean;
  children?: Omit<NavDef, 'permission' | 'children'>[];
}

/** Modules appear here as they are built; each is shown only to users who may open it. */
const NAV: NavDef[] = [
  { to: '/', label: 'İdarə paneli', icon: <LayoutDashboard />, permission: 'dashboard.view', end: true },
  { to: '/bookings', label: 'Rezervasiyalar', icon: <CalendarCheck />, permission: 'bookings.view' },
  { to: '/scan', label: 'Bilet skaneri', icon: <ScanLine />, permission: 'tickets.scan' },
  { to: '/customers', label: 'Müştərilər', icon: <Users />, permission: 'customers.view' },
  { to: '/requests', label: 'Sorğular', icon: <Send />, permission: 'requests.view' },
  { to: '/quotations', label: 'Təkliflər', icon: <FileText />, permission: 'quotations.view' },
  {
    to: '/finance', label: 'Maliyyə', icon: <Wallet />, permission: 'finance.view',
    children: [
      { to: '/finance', label: 'İcmal', icon: <PieChart />, end: true },
      { to: '/finance/payments', label: 'Ödənişlər', icon: <Banknote /> },
      { to: '/finance/expenses', label: 'Xərclər', icon: <ReceiptText /> },
    ],
  },
  { to: '/reports', label: 'Hesabatlar', icon: <BarChart3 />, permission: 'reports.view' },
  { to: '/services', label: 'Xidmətlər', icon: <MapPinned />, permission: 'services.view' },
  { to: '/team', label: 'Komanda', icon: <UsersRound />, permission: 'employees.view' },
  { to: '/company', label: 'Şirkət', icon: <Building2 />, permission: 'settings.view' },
];

function Notifications() {
  const qc = useQueryClient();
  const open = useOpenNotification();
  const unread = useQuery({ queryKey: ['notifications', 'unread'], queryFn: () => api.get<{ unread: number }>(`${B}/notifications/unread-count`), refetchInterval: 60_000 });
  const list = useQuery({ queryKey: ['notifications', 'list'], queryFn: () => api.get<Page<Notification>>(`${B}/notifications`, { size: 10 }), enabled: false });
  const readAll = useMutation({
    mutationFn: () => api.post(`${B}/notifications/read-all`),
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
            {list.data && list.data.items.length === 0 && <EmptyState compact title="Bildiriş yoxdur" description="Yeni rezervasiya və müraciətlər burada görünəcək." />}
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
  const { me, logout, switchCompany } = useAuth();
  const nav = useNavigate();
  if (!me) return null;
  const others = me.companies.filter((c) => c.id !== me.company?.id);
  return (
    <Menu
      label="Hesab menyusu"
      trigger={
        <Button variant="tertiary" iconEnd={<ChevronDown size={16} />} className="max-w-28 sm:max-w-56">
          <span className="truncate">{me.user.fullName}</span>
        </Button>
      }
      items={[
        ...others.map((c) => ({ label: c.name, icon: <Building2 size={16} />, onSelect: () => void switchCompany(c.id) })),
        { label: 'Profil və təhlükəsizlik', icon: <UserRound size={16} />, onSelect: () => nav('/profile'), separatorBefore: others.length > 0 },
        { label: 'Çıxış', icon: <LogOut size={16} />, onSelect: () => void logout(), separatorBefore: true },
      ]}
    />
  );
}

export function BusinessShell() {
  const { me, can } = useAuth();
  const { pathname } = useLocation();
  const items = NAV.filter((n) => can(n.permission)).map(({ permission: _p, ...n }) => n);
  return (
    <AppShell
      brand={<Logo />}
      nav={[{ items }]}
      activePath={pathname}
      topbar={
        <>
          {import.meta.env.VITE_APP_ENV === 'test' && <span className="type-caption mr-2 rounded-full bg-[#FEF3C7] px-2.5 py-1 font-semibold text-[#92400E]">Test mühiti</span>}
          {me?.company && <span className="type-p-body mr-2 hidden truncate font-semibold text-fg md:block">{me.company.name}</span>}
          <Notifications />
          <AccountMenu />
        </>
      }
      sidebarFooter={me?.company && <p className="type-caption truncate text-muted">{me.company.name}</p>}
    >
      <Outlet />
    </AppShell>
  );
}
