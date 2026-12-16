import { useQuery } from '@tanstack/react-query';
import { Alert, Card, CardHeader, DataTable, Donut, EmptyState, PageHeader, Skeleton, StatCard, TrendChart, categorical, formatDate, formatMoney, formatNumber, statusColors, Facts, type Column } from '@aztrip/ui';
import type { Money, Page } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { BadgeCheck, Building2, CalendarCheck, HandCoins, LifeBuoy, LogIn, MapPinned, MessageSquareQuote, UserPlus, Users, Wallet, Hourglass, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { api, A } from '../lib/api';
import { companyStatusLabels } from '../lib/labels';
import type { AdminCustomerRow, AdminDashboard } from '../lib/types';

function isoDaysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Money lists carry one entry per currency and are never converted: AZN leads, the others follow in the caption. */
function lead(m: Money[] | undefined): Money | null {
  return m?.find((x) => x.currency === 'AZN') ?? m?.[0] ?? null;
}
function rest(m: Money[] | undefined): [LucideIcon, string][] {
  const first = lead(m);
  return (m ?? []).filter((x) => x !== first).map((x) => [Wallet, formatMoney(x.amount, x.currency)]);
}
function owed(m: Money[]): [LucideIcon, string][] {
  return m.map((x) => [Hourglass, `Qalıq: ${formatMoney(x.amount, x.currency)}`]);
}

const sliceColor: Record<string, string> = {
  APPROVED: statusColors.success,
  PENDING_REVIEW: statusColors.warning,
  UNDER_REVIEW: statusColors.info,
  REVISION_REQUIRED: categorical[0],
  REJECTED: statusColors.danger,
  SUSPENDED: categorical[4],
  DRAFT: statusColors.neutral,
  DEACTIVATED: '#9CA3AF',
};

function Attention({ to, icon, label, value, hint }: { to: string | null; icon: React.ReactNode; label: string; value: number | undefined; hint: string }) {
  const body = (
    <div className="flex items-center gap-4 rounded-card border border-line bg-white p-4 transition-shadow hover:shadow-md">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C] [&>svg]:size-5" aria-hidden="true">{icon}</span>
      <div className="min-w-0">
        <p className="type-label text-fg-2">{label}</p>
        <p className="num text-2xl font-bold text-fg">{value === undefined ? '—' : formatNumber(value)}</p>
        <p className="type-caption text-muted">{hint}</p>
      </div>
    </div>
  );
  return to ? <Link to={to} className="block rounded-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">{body}</Link> : body;
}

const dayLabel = (date: string) => formatDate(date, false).replace(/^(\d+) (\S{3})\S*$/, '$1 $2');

function CustomerStats({ d }: { d: AdminDashboard }) {
  const share = (n: number) => (d.customers ? `${Math.round((n / d.customers) * 100)}%` : '');
  const rows: [LucideIcon, string, number, string][] = [
    [Users, 'Cəmi qeydiyyat', d.customers, ''],
    [UserPlus, 'Son 30 gündə yeni', d.customerStats.added, share(d.customerStats.added)],
    [BadgeCheck, 'E-poçtu təsdiqlənib', d.customerStats.verified, share(d.customerStats.verified)],
    [LogIn, 'Google ilə daxil olur', d.customerStats.google, share(d.customerStats.google)],
    [CalendarCheck, 'Rezervasiya edib', d.customerStats.booked, share(d.customerStats.booked)],
  ];
  return (
    <dl className="m-0 divide-y divide-line">
      {rows.map(([Icon, label, value, part]) => (
        <div key={label} className="flex items-center gap-3 py-3 text-sm">
          <Icon className="size-4 shrink-0 text-muted" aria-hidden="true" />
          <dt className="min-w-0 flex-1 text-fg-2">{label}</dt>
          <dd className="num m-0 font-semibold text-fg">{formatNumber(value)}</dd>
          <dd className="num m-0 w-10 text-right text-muted">{part}</dd>
        </div>
      ))}
    </dl>
  );
}

const latestColumns: Column<AdminCustomerRow>[] = [
  { key: 'name', header: 'Müştəri', cell: (r) => <div className="min-w-0 py-1.5"><p className="truncate font-semibold text-fg">{r.fullName}</p><p className="type-caption truncate text-muted">{r.email}</p></div> },
  { key: 'phone', header: 'Telefon', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => (r.phone ? <span className="num text-fg">{r.phone}</span> : <span className="text-muted">Göstərilməyib</span>) },
  { key: 'verified', header: 'E-poçt', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{r.emailVerifiedAt ? 'Təsdiqlənib' : 'Təsdiqlənməyib'}</span> },
  { key: 'bookings', header: 'Rezervasiya', align: 'right', cell: (r) => formatNumber(r.bookings) },
  { key: 'created', header: 'Qeydiyyat', className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{formatDate(r.createdAt)}</span> },
];

/** The newest sign-ups by name; only for administrators who may see customers. */
function LatestCustomers() {
  const list = useQuery({ queryKey: ['customers', 'latest'], queryFn: () => api.get<Page<AdminCustomerRow>>(`${A}/customers`, { page: 1, size: 5 }) });
  return (
    <Card className="mb-6">
      <CardHeader title="Son qeydiyyatdan keçənlər" action={<Link to="/customers" className="type-label shrink-0 font-semibold text-primary">Hamısına bax</Link>} />
      <DataTable caption="Son qeydiyyatdan keçənlər" columns={latestColumns} rows={list.data?.items} rowKey={(r) => r.id} loading={list.isLoading} error={list.isError && !list.data} onRetry={() => void list.refetch()} />
    </Card>
  );
}

export function DashboardPage() {
  const { can } = useAuth();
  const from = isoDaysAgo(29);
  const to = isoDaysAgo(0);
  const q = useQuery({ queryKey: ['dashboard', from, to], queryFn: () => api.get<AdminDashboard>(`${A}/dashboard`, { from, to }) });
  const d = q.data;

  return (
    <>
      <PageHeader title="İdarə paneli" description="Platformanın son 30 günü." />
      {q.isError && !d && <Alert tone="danger" title="Məlumat yüklənmədi">{errorMessage(q.error)}</Alert>}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Attention to={can('platform.companies.view') ? '/companies?status=PENDING_REVIEW' : null} icon={<Building2 />} label="Yoxlama gözləyən şirkətlər" value={d?.companiesPending} hint="Təsdiq gözləyir" />
        <Attention to={can('platform.listings.view') ? '/moderation' : null} icon={<MapPinned />} label="Moderasiya gözləyən turlar" value={d?.toursPending} hint={d ? `Yayımda: ${formatNumber(d.toursPublished)} tur` : 'Yayım üçün baxış'} />
        <Attention to={can('platform.requests.view') ? '/requests' : null} icon={<MessageSquareQuote />} label="Açıq səyahət sorğuları" value={d?.openRequests} hint="Müştəri sorğuları" />
        <Attention to={can('platform.support.view') ? '/support' : null} icon={<LifeBuoy />} label="Açıq dəstək müraciətləri" value={d?.openTickets} hint="Cavab gözləyir" />
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={!d} tone="orange" icon={<Wallet />} label="Satış (GMV)" value={d ? lead(d.gmv)?.amount ?? 0 : null} format={(n) => formatMoney(n, lead(d?.gmv)?.currency ?? 'AZN')} caption={d ? (rest(d.gmv).length ? <Facts items={rest(d.gmv)} /> : 'Marketplace və şirkət satışı') : undefined} />
        <StatCard loading={!d} tone="teal" icon={<HandCoins />} label="Hesablanan komissiya" value={d ? lead(d.commissionAccrued)?.amount ?? 0 : null} format={(n) => formatMoney(n, lead(d?.commissionAccrued)?.currency ?? 'AZN')} caption={d && (d.commissionOutstanding.length || rest(d.commissionAccrued).length) ? <Facts items={[...rest(d.commissionAccrued), ...owed(d.commissionOutstanding)]} /> : undefined} />
        <StatCard loading={!d} tone="blue" icon={<CalendarCheck />} label="Rezervasiyalar" value={d?.bookings ?? null} format={formatNumber} caption={d ? `Marketplace: ${formatNumber(d.bookingsMarketplace)}` : undefined} />
        <StatCard loading={!d} tone="pink" icon={<Users />} label="Müştərilər" value={d?.customers ?? null} format={formatNumber} caption={d ? `Son 30 gündə yeni: ${formatNumber(d.customerStats.added)}` : undefined} />
      </div>

      <div className="mb-6 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="flex flex-col">
          <CardHeader title="Yeni müştəri qeydiyyatları" description="Saytdan qeydiyyatdan keçən turistlər, son 30 gün" />
          {!d ? <Skeleton className="h-64 w-full" /> : (
            <TrendChart fill label="Gündəlik yeni qeydiyyat sayı" kind="bar" color={categorical[0]} data={d.series.map((s) => ({ label: dayLabel(s.date), title: formatDate(s.date), value: s.signups }))} />
          )}
        </Card>
        <Card>
          <CardHeader title="Müştəri statistikası" description="Silinmiş hesablar sayılmır" />
          {!d ? <Skeleton className="h-52 w-full" /> : <CustomerStats d={d} />}
        </Card>
      </div>

      {can('platform.customers.view') && <LatestCustomers />}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="flex flex-col">
          <CardHeader title="Gündəlik rezervasiya sayı" description="Son 30 gün" />
          {!d ? <Skeleton className="h-64 w-full" /> : d.series.length === 0 ? <EmptyState compact kind="empty" title="Rezervasiya yoxdur" description="Dövr üzrə rezervasiya gəldikdə qrafik burada görünəcək." /> : (
            <TrendChart fill label="Gündəlik rezervasiya sayı" kind="bar" color={categorical[1]} data={d.series.map((s) => ({ label: dayLabel(s.date), title: formatDate(s.date), value: s.bookings }))} />
          )}
        </Card>
        <Card className="flex flex-col">
          <CardHeader title="Şirkətlər statusa görə" description="Bütün qeydiyyatlar" />
          {!d ? <Skeleton className="h-52 w-full" /> : d.companiesByStatus.every((s) => s.count === 0) ? <EmptyState compact kind="empty" title="Şirkət yoxdur" description="Qeydiyyatdan keçən şirkətlər burada görünəcək." /> : (
            <Donut stacked label="Şirkətlər statusa görə" centerLabel="Şirkət" slices={d.companiesByStatus.map((s) => ({ label: companyStatusLabels[s.status] ?? s.status, value: s.count, color: sliceColor[s.status] }))} />
          )}
        </Card>
      </div>
    </>
  );
}
