import { AppShell, Button, Logo, Menu } from '@aztrip/ui';
import { Building2, CalendarCheck, FileSpreadsheet, FileText, HelpCircle, Megaphone, ScrollText, Settings, ShieldCheck, SlidersHorizontal, Database, HandCoins, Percent, Wallet, ChevronDown, LayoutDashboard, LifeBuoy, LogOut, MapPinned, MessageSquareQuote, UserRound, Users } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider';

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
          <AccountMenu />
        </>
      }
    >
      <Outlet />
    </AppShell>
  );
}
