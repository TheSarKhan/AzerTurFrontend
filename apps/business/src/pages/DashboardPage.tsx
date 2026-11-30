import { useMutation, useQuery } from '@tanstack/react-query';
import { Alert, Button, Card, CardHeader, Donut, EmptyState, FunnelBars, PageHeader, ProgressRing, SegmentedControl, Skeleton, StatCard, TrendChart, categorical, formatDate, formatDateTime, formatMoney, formatNumber, statusColors, useToast } from '@aztrip/ui';
import type { Dashboard, Money, Pipeline, ReportRow } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { AlertCircle, CalendarCheck, CalendarClock, CircleDollarSign, Inbox, ListChecks, RefreshCcw, Receipt, Route, UserPlus, Wallet } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { api, B } from '../lib/api';
import { bookingStatusLabels, companyStatusLabels, sourceLabels } from '../lib/labels';

function isoDaysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const sumIn = (m: Money[] | undefined, cur: string) => m?.find((x) => x.currency === cur)?.amount ?? 0;
const pct = (cur: number, prev: number) => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);
const shortDate = (iso: string) => formatDate(iso, false).replace(/^(\d+) (\S{3})\S*$/, '$1 $2');
const compact = (n: number) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(1)} M` : n >= 1000 ? `${+(n / 1000).toFixed(1)} K` : String(Math.round(n)));

const statusExplain: Record<string, string> = {
  DRAFT: 'Qeydiyyat tamamlanmayıb. Sənədləri, bank hesabını və xidmət kateqoriyalarını əlavə edib yoxlamaya göndərin. Təsdiqə qədər elan yayımlamaq mümkün deyil.',
  PENDING_REVIEW: 'Qeydiyyatınız yoxlama növbəsindədir. Nəticə e-poçtla və bildirişlə gələcək.',
  UNDER_REVIEW: 'Qeydiyyatınız hazırda yoxlanılır.',
  REVISION_REQUIRED: 'Yoxlama zamanı düzəliş tələb olundu. Qeydiyyat məlumatlarını düzəldib yenidən göndərin.',
  REJECTED: 'Qeydiyyat rədd edilib. Səbəb üçün dəstək ilə əlaqə saxlayın.',
  SUSPENDED: 'Şirkət hesabı müvəqqəti dayandırılıb. Elanlar marketplace-də görünmür.',
};

const statusSlices: { keys: string[]; label: string; color: string }[] = [
  { keys: ['NEW'], label: bookingStatusLabels.NEW!, color: statusColors.info },
  { keys: ['PENDING_CONFIRMATION'], label: bookingStatusLabels.PENDING_CONFIRMATION!, color: statusColors.warning },
  { keys: ['CONFIRMED'], label: bookingStatusLabels.CONFIRMED!, color: statusColors.success },
  { keys: ['IN_PROGRESS'], label: bookingStatusLabels.IN_PROGRESS!, color: categorical[2] },
  { keys: ['COMPLETED'], label: bookingStatusLabels.COMPLETED!, color: statusColors.neutral },
  { keys: ['CANCELLED', 'REJECTED', 'EXPIRED'], label: 'Bağlanıb', color: statusColors.danger },
];

const leadStages: [string, string][] = [['NEW', 'Yeni'], ['CONTACTED', 'Əlaqə qurulub'], ['REQUIREMENTS_DEFINED', 'Tələblər müəyyən edilib'], ['OFFER_SENT', 'Təklif göndərilib'], ['NEGOTIATION', 'Danışıqlar'], ['WON', 'Qazanılıb']];

const activityMeta: Record<string, { label: string; icon: ReactNode; bg: string; fg: string }> = {
  'booking.created': { label: 'Yeni rezervasiya', icon: <CalendarCheck />, bg: 'bg-[#DBEAFE]', fg: 'text-[#1D4ED8]' },
  'booking.status': { label: 'Status dəyişdi', icon: <RefreshCcw />, bg: 'bg-[#FFEDD5]', fg: 'text-[#C2410C]' },
  'booking.payment': { label: 'Ödəniş qeyd olundu', icon: <CircleDollarSign />, bg: 'bg-[#DCFCE7]', fg: 'text-[#15803D]' },
  'booking.refund': { label: 'Qaytarma', icon: <Receipt />, bg: 'bg-[#FEE2E2]', fg: 'text-[#B91C1C]' },
  'lead.created': { label: 'Yeni müraciət', icon: <UserPlus />, bg: 'bg-[#EDE9FE]', fg: 'text-[#6D28D9]' },
};

function Section({ title, description, children, action, className, center }: { title: string; description?: string; children: ReactNode; action?: ReactNode; className?: string; center?: boolean }) {
  return (
    <Card className={`flex flex-col ${className ?? ''}`}>
      <CardHeader title={title} description={description} action={action} />
      <div className={`flex flex-1 flex-col ${center ? 'justify-center' : ''}`}>{children}</div>
    </Card>
  );
}

export function DashboardPage() {
  const { me, can, reload } = useAuth();
  const toast = useToast();
  const [days, setDays] = useState<'7' | '30' | '90'>('30');
  const [metric, setMetric] = useState<'sales' | 'bookings'>('sales');
  const [currencyPick, setCurrencyPick] = useState<string | null>(null);
  const n = Number(days);
  const range = { from: isoDaysAgo(n - 1), to: isoDaysAgo(0) };

  const cur = useQuery({ queryKey: ['dashboard', days], queryFn: () => api.get<Dashboard>(`${B}/dashboard`, range), placeholderData: (p) => p });
  const prev = useQuery({ queryKey: ['dashboard', 'prev', days], queryFn: () => api.get<Dashboard>(`${B}/dashboard`, { from: isoDaysAgo(2 * n - 1), to: isoDaysAgo(n) }) });
  const statuses = useQuery({ queryKey: ['report-status', days], queryFn: () => api.get<ReportRow[]>(`${B}/reports/bookings`, range), enabled: can('reports.view') });
  const pipeline = useQuery({ queryKey: ['pipeline-summary'], queryFn: () => api.get<Pipeline>(`${B}/leads/pipeline`, { perColumn: 1 }), enabled: can('leads.view') });
  const resend = useMutation({
    mutationFn: () => api.post(`${B}/auth/resend-verification`),
    onSuccess: () => toast.show({ title: 'Təsdiq məktubu göndərildi', tone: 'success' }),
    onError: (e) => toast.show({ title: errorMessage(e), tone: 'danger' }),
  });

  const d = cur.data;
  const p = prev.data;
  const currencies = useMemo(() => Array.from(new Set([...(d?.sales ?? []), ...(d?.revenue ?? []), ...(d?.receivables ?? [])].map((m) => m.currency))), [d]);
  const mainCurrency = currencyPick && currencies.includes(currencyPick) ? currencyPick : [...(d?.sales ?? [])].sort((a, b) => b.amount - a.amount)[0]?.currency ?? currencies[0] ?? 'AZN';
  const money = (v: number) => formatMoney(v, mainCurrency);

  const salesSpark = d?.series.map((s) => sumIn(s.sales, mainCurrency)) ?? [];
  const bookingSpark = d?.series.map((s) => s.bookings) ?? [];
  const salesNow = sumIn(d?.sales, mainCurrency);
  const revenueNow = sumIn(d?.revenue, mainCurrency);
  const collected = salesNow > 0 ? Math.min(100, Math.round((revenueNow / salesNow) * 100)) : null;

  const statusData = useMemo(() => {
    const rows = statuses.data ?? [];
    return statusSlices.map((s) => ({ label: s.label, color: s.color, value: rows.filter((r) => s.keys.includes(r.key)).reduce((a, r) => a + r.count, 0) }));
  }, [statuses.data]);
  const sourceData = (d?.bySource ?? []).slice().sort((a, b) => b.count - a.count).map((s) => ({ label: sourceLabels[s.key] ?? s.key, value: s.count }));
  const funnel = useMemo(() => {
    const cols = new Map((pipeline.data?.columns ?? []).map((c) => [c.status, c]));
    return leadStages.map(([key, label]) => {
      const c = cols.get(key);
      const total = c?.totals.find((t) => t.currency === mainCurrency)?.amount;
      return { label, value: c?.count ?? 0, detail: total ? formatMoney(total, mainCurrency) : undefined, color: key === 'WON' ? statusColors.success : undefined };
    });
  }, [pipeline.data, mainCurrency]);

  const attention = [
    d && d.newBookings > 0 && { icon: <CalendarClock />, tone: 'text-[#1D4ED8] bg-[#DBEAFE]', text: `${d.newBookings} yeni rezervasiya sorğusu təsdiq gözləyir` },
    d && d.overdueTasks > 0 && { icon: <ListChecks />, tone: 'text-[#B91C1C] bg-[#FEE2E2]', text: `${d.overdueTasks} tapşırığın vaxtı keçib` },
    d && d.newLeads > 0 && { icon: <Inbox />, tone: 'text-[#6D28D9] bg-[#EDE9FE]', text: `${d.newLeads} yeni müraciət daxil olub` },
  ].filter(Boolean) as { icon: ReactNode; tone: string; text: string }[];

  const company = me?.company;
  const first = me?.user.fullName.split(' ')[0] ?? '';
  const today = formatDate(new Date());

  return (
    <>
      <PageHeader
        title={first ? `Salam, ${first}` : 'İdarə paneli'}
        description={company ? `${company.name}, ${today}` : today}
        actions={
          <>
            {currencies.length > 1 && <SegmentedControl label="Valyuta" value={mainCurrency} onChange={setCurrencyPick} options={currencies.map((c) => ({ value: c, label: c }))} />}
            <SegmentedControl label="Dövr" value={days} onChange={setDays} options={[{ value: '7', label: '7 gün' }, { value: '30', label: '30 gün' }, { value: '90', label: '90 gün' }]} />
          </>
        }
      />

      <div className="mb-6 flex flex-col gap-3 empty:hidden">
        {me && !me.user.emailVerified && (
          <Alert tone="warning" title="E-poçt ünvanı təsdiqlənməyib" action={<Button size="sm" variant="secondary" loading={resend.isPending} onClick={() => resend.mutate()}>Məktubu yenidən göndər</Button>}>
            Şirkət qeydiyyatını yoxlamaya göndərmək üçün e-poçtunuzu təsdiqləyin.
          </Alert>
        )}
        {company && company.status !== 'APPROVED' && (
          <Alert tone={company.status === 'REJECTED' || company.status === 'SUSPENDED' ? 'danger' : 'info'} title={`Şirkət statusu: ${companyStatusLabels[company.status] ?? company.status}`} action={<div className="flex gap-2">{can('settings.view') && <Link to="/company" className="inline-flex h-9 items-center rounded-control border border-line-input bg-white px-3 text-sm font-semibold text-fg hover:bg-page-alt">Şirkət səhifəsinə keç</Link>}<Button size="sm" variant="tertiary" onClick={() => void reload()}>Statusu yenilə</Button></div>}>
            {statusExplain[company.status]}
          </Alert>
        )}
      </div>

      {cur.isError && !d ? (
        <Card padded={false}><EmptyState kind="error" description={errorMessage(cur.error)} action={<Button variant="secondary" onClick={() => void cur.refetch()}>Yenidən yüklə</Button>} /></Card>
      ) : (
        <div className={`flex flex-col gap-6 transition-opacity ${cur.isFetching && d ? 'opacity-70' : ''}`}>
          {attention.length > 0 && (
            <div className="flex flex-wrap gap-x-8 gap-y-3 rounded-card border border-line bg-white px-5 py-4">
              {attention.map((a, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-control [&>svg]:size-[18px] ${a.tone}`} aria-hidden="true">{a.icon}</span>
                  <p className="type-p-body text-fg">{a.text}</p>
                </div>
              ))}
            </div>
          )}

          {/* headline numbers */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard className="animate-slide-up" loading={!d} tone="orange" icon={<Wallet />} label="Satış" value={d ? salesNow : null} format={money} delta={p ? pct(salesNow, sumIn(p.sales, mainCurrency)) : null} caption="əvvəlki dövrə nisbətən" spark={salesSpark} />
            <StatCard className="animate-slide-up [animation-delay:60ms]" loading={!d} tone="teal" icon={<CircleDollarSign />} label="Daxil olan ödənişlər" value={d ? revenueNow : null} format={money} delta={p ? pct(revenueNow, sumIn(p.revenue, mainCurrency)) : null} caption={collected !== null ? `satışın ${collected}%-i ödənilib` : 'əvvəlki dövrə nisbətən'}
              extra={collected !== null ? <div className="mt-2 h-1.5 rounded-full bg-page-alt" role="presentation"><div className="h-1.5 rounded-full transition-[width] duration-700" style={{ width: `${collected}%`, background: categorical[2] }} /></div> : undefined} />
            <StatCard className="animate-slide-up [animation-delay:120ms]" loading={!d} tone="blue" icon={<CalendarCheck />} label="Rezervasiyalar" value={d ? d.bookings : null} format={formatNumber} delta={p ? pct(d?.bookings ?? 0, p.bookings) : null} caption={d ? `${d.newBookings} yeni, ${d.confirmedBookings} təsdiqlənib` : undefined} spark={bookingSpark} />
            <StatCard className="animate-slide-up [animation-delay:180ms]" loading={!d} tone="pink" icon={<AlertCircle />} label="Qalıq borc" value={d ? sumIn(d.receivables, mainCurrency) : null} format={money} caption="bütün dövrlər üzrə ödənilməmiş məbləğ" deltaGoodWhen="down" />
          </div>

          {/* trend and sources */}
          <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Card className="flex flex-col">
              <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="type-p-card text-fg">{metric === 'sales' ? 'Satışın dinamikası' : 'Rezervasiyaların dinamikası'}</h2>
                  <p className="type-p-body text-fg-2">{metric === 'sales' ? `${mainCurrency} üzrə gündəlik satış` : 'Gündəlik yeni rezervasiya sayı'}</p>
                </div>
                <SegmentedControl label="Göstərici" value={metric} onChange={setMetric} options={[{ value: 'sales', label: 'Satış' }, { value: 'bookings', label: 'Rezervasiya' }]} />
              </div>
              {d ? (
                <TrendChart
                  fill
                  key={`${metric}-${mainCurrency}-${days}`}
                  label={metric === 'sales' ? 'Gündəlik satış' : 'Gündəlik rezervasiya sayı'}
                  kind={metric === 'sales' ? 'area' : 'bar'}
                  color={metric === 'sales' ? categorical[0] : categorical[1]}
                  data={d.series.map((s) => ({ label: shortDate(s.date), title: formatDate(s.date), value: metric === 'sales' ? sumIn(s.sales, mainCurrency) : s.bookings }))}
                  formatValue={metric === 'sales' ? money : formatNumber}
                  formatTick={metric === 'sales' ? compact : formatNumber}
                  unit={metric === 'bookings' ? 'rezervasiya' : undefined}
                />
              ) : <Skeleton className="h-[260px] w-full" />}
            </Card>
            <Section center title="Rezervasiya mənbələri" description="Seçilmiş dövrdə kanallar üzrə">
              {!d ? <Skeleton className="h-52 w-full" /> : sourceData.length === 0 ? <EmptyState compact kind="empty" title="Rezervasiya yoxdur" description="Dövr üzrə rezervasiya gəldikdə mənbələr burada görünəcək." /> : <Donut label="Rezervasiya mənbələri" slices={sourceData} centerLabel="rezervasiya" size={176} stacked />}
            </Section>
          </div>

          {/* status, funnel, departures */}
          <div className="grid gap-6 xl:grid-cols-2">
            {can('reports.view') && (
              <Section center title="Rezervasiya statusları" description="Dövr üzrə vəziyyət">
                {statuses.isLoading ? <Skeleton className="h-52 w-full" /> : statusData.every((s) => s.value === 0) ? <p className="type-p-body text-fg-2">Seçilmiş dövrdə rezervasiya yoxdur.</p> : <Donut label="Rezervasiya statusları" slices={statusData} centerLabel="rezervasiya" size={176} stacked />}
              </Section>
            )}
            {can('leads.view') && (
              <Section title="Müraciət qıfı" description="Satış mərhələləri üzrə">
                {pipeline.isLoading ? <Skeleton className="h-52 w-full" /> : <FunnelBars stages={funnel} formatValue={formatNumber} fill />}
              </Section>
            )}
          </div>

          {/* activity and departures */}
          <div className="grid gap-6 xl:grid-cols-2">
            <Section title="Son fəaliyyətlər">
              {!d ? <Skeleton className="h-40 w-full" /> : d.recent.length === 0 ? <p className="type-p-body text-fg-2">Hələlik fəaliyyət yoxdur.</p> : (
                <ol className="relative flex flex-1 flex-col justify-between gap-4 before:absolute before:bottom-5 before:left-5 before:top-5 before:w-px before:bg-line">
                  {d.recent.slice(0, 5).map((a, i) => {
                    const m = activityMeta[a.type] ?? { label: a.type, icon: <Route />, bg: 'bg-page-alt', fg: 'text-fg-2' };
                    return (
                      <li key={i} className="relative flex items-start gap-4">
                        <span className={`relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full ring-4 ring-white [&>svg]:size-5 ${m.bg} ${m.fg}`} aria-hidden="true">{m.icon}</span>
                        <div className="min-w-0 flex-1 pt-0.5">
                          <p className="type-p-body font-semibold text-fg">{m.label}</p>
                          <p className="type-p-body truncate text-fg-2">{a.title}</p>
                        </div>
                        <p className="type-caption hidden shrink-0 pt-1 text-muted sm:block">{formatDateTime(a.at)}</p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Section>
            <Section title="Yaxınlaşan səfərlər" description="Doluluq: rezerv olunmuş yer / ümumi yer">
              {!d ? <Skeleton className="h-52 w-full" /> : d.upcoming.length === 0 ? <EmptyState compact kind="empty" title="Səfər yoxdur" description="Yeni tarix əlavə etdikdə burada görünəcək." /> : (
                <ul className="flex flex-1 flex-col justify-between divide-y divide-line">
                  {d.upcoming.slice(0, 5).map((u, i) => (
                    <li key={i} className="flex flex-1 items-center gap-3 py-2">
                      <ProgressRing value={u.capacity ? (u.booked / u.capacity) * 100 : 0} label={`${u.title} doluluğu`} color={u.booked >= u.capacity ? statusColors.success : categorical[0]} />
                      <div className="min-w-0 flex-1">
                        <p className="type-p-body truncate font-semibold text-fg">{u.title}</p>
                        <p className="type-caption text-muted">{formatDate(u.date)}</p>
                      </div>
                      <p className="num type-p-body shrink-0 text-fg-2">{u.booked}<span className="text-muted"> / {u.capacity}</span></p>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        </div>
      )}
    </>
  );
}
