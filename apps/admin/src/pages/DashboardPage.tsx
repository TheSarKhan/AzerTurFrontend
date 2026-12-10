import { useQuery } from '@tanstack/react-query';
import { Alert, Card, CardHeader, Donut, EmptyState, PageHeader, Skeleton, StatCard, TrendChart, categorical, formatDate, formatMoney, formatNumber, statusColors, Facts } from '@aztrip/ui';
import type { Money } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Building2, CalendarCheck, HandCoins, LifeBuoy, MapPinned, MessageSquareQuote, Users, Wallet, Hourglass, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { api, A } from '../lib/api';
import { companyStatusLabels } from '../lib/labels';
import type { AdminDashboard } from '../lib/types';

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
        <Attention to={can('platform.listings.view') ? '/moderation' : null} icon={<MapPinned />} label="Moderasiya gözləyən turlar" value={d?.toursPending} hint="Yayım üçün baxış" />
        <Attention to={can('platform.requests.view') ? '/requests' : null} icon={<MessageSquareQuote />} label="Açıq səyahət sorğuları" value={d?.openRequests} hint="Müştəri sorğuları" />
        <Attention to={can('platform.support.view') ? '/support' : null} icon={<LifeBuoy />} label="Açıq dəstək müraciətləri" value={d?.openTickets} hint="Cavab gözləyir" />
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard loading={!d} tone="orange" icon={<Wallet />} label="Satış (GMV)" value={d ? lead(d.gmv)?.amount ?? 0 : null} format={(n) => formatMoney(n, lead(d?.gmv)?.currency ?? 'AZN')} caption={d ? (rest(d.gmv).length ? <Facts items={rest(d.gmv)} /> : 'Marketplace və şirkət satışı') : undefined} />
        <StatCard loading={!d} tone="teal" icon={<HandCoins />} label="Hesablanan komissiya" value={d ? lead(d.commissionAccrued)?.amount ?? 0 : null} format={(n) => formatMoney(n, lead(d?.commissionAccrued)?.currency ?? 'AZN')} caption={d && (d.commissionOutstanding.length || rest(d.commissionAccrued).length) ? <Facts items={[...rest(d.commissionAccrued), ...owed(d.commissionOutstanding)]} /> : undefined} />
        <StatCard loading={!d} tone="blue" icon={<CalendarCheck />} label="Rezervasiyalar" value={d?.bookings ?? null} format={formatNumber} caption={d ? `Marketplace: ${formatNumber(d.bookingsMarketplace)}` : undefined} />
        <StatCard loading={!d} tone="pink" icon={<Users />} label="Müştərilər" value={d?.customers ?? null} format={formatNumber} caption={d ? `${formatNumber(d.companiesApproved)} təsdiqli şirkət, ${formatNumber(d.toursPublished)} yayımlanmış tur` : undefined} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card className="flex flex-col">
          <CardHeader title="Gündəlik rezervasiya sayı" description="Son 30 gün" />
          {!d ? <Skeleton className="h-64 w-full" /> : d.series.length === 0 ? <EmptyState compact kind="empty" title="Rezervasiya yoxdur" description="Dövr üzrə rezervasiya gəldikdə qrafik burada görünəcək." /> : (
            <TrendChart fill label="Gündəlik rezervasiya sayı" kind="bar" color={categorical[1]} data={d.series.map((s) => ({ label: formatDate(s.date, false).replace(/^(\d+) (\S{3})\S*$/, '$1 $2'), title: formatDate(s.date), value: s.bookings }))} />
          )}
        </Card>
        <Card className="flex flex-col">
          <CardHeader title="Şirkətlər statusa görə" description="Bütün qeydiyyatlar" />
          {!d ? <Skeleton className="h-52 w-full" /> : d.companiesByStatus.every((s) => s.count === 0) ? <EmptyState compact kind="empty" title="Şirkət yoxdur" description="Qeydiyyatdan keçən şirkətlər burada görünəcək." /> : (
            <Donut label="Şirkətlər statusa görə" centerLabel="Şirkət" slices={d.companiesByStatus.map((s) => ({ label: companyStatusLabels[s.status] ?? s.status, value: s.count, color: sliceColor[s.status] }))} />
          )}
        </Card>
      </div>
    </>
  );
}
