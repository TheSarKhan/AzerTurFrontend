import { useMutation, useQuery } from '@tanstack/react-query';
import { Alert, Button, Card, CardHeader, Donut, EmptyState, PageHeader, ProgressRing, SegmentedControl, Skeleton, StatCard, TrendChart, categorical, formatDate, formatDateTime, formatMoney, formatNumber, statusColors, buttonClass, useToast } from '@aztrip/ui';
import type { Dashboard, FinanceSummary, Money, ReportRow } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { AlertCircle, ArrowRight, Bell, CalendarCheck, CalendarClock, CircleDollarSign, RefreshCcw, Receipt, Route, TrendingUp, UserPlus, Wallet } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { notificationTarget } from '../lib/notify';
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


const activityMeta: Record<string, { label: string; icon: ReactNode; bg: string; fg: string }> = {
  'booking.created': { label: 'Yeni rezervasiya', icon: <CalendarCheck />, bg: 'bg-[#DBEAFE]', fg: 'text-[#1D4ED8]' },
  'booking.status': { label: 'Status dəyişdi', icon: <RefreshCcw />, bg: 'bg-[#FFEDD5]', fg: 'text-[#C2410C]' },
  'booking.payment': { label: 'Ödəniş qeyd olundu', icon: <CircleDollarSign />, bg: 'bg-[#DCFCE7]', fg: 'text-[#15803D]' },
  'booking.refund': { label: 'Qaytarma', icon: <Receipt />, bg: 'bg-[#FEE2E2]', fg: 'text-[#B91C1C]' },
  'lead.created': { label: 'Yeni müraciət', icon: <UserPlus />, bg: 'bg-[#EDE9FE]', fg: 'text-[#6D28D9]' },
};

/** A list row that becomes a link only when its target exists in this app. */
function ActivityRow({ to, className, children }: { to: string | null; className: string; children: ReactNode }) {
  return to ? <Link to={to} className={`${className} rounded-control hover:bg-page-alt/60`}>{children}</Link> : <div className={className}>{children}</div>;
}

/** Wraps a card in a link when the viewer may open the module behind it. */
function DashLink({ to, children }: { to: string | null; children: ReactNode }) {
  if (!to) return <>{children}</>;
  return <Link to={to} className="block rounded-card transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">{children}</Link>;
}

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
  const fin = useQuery({ queryKey: ['dashboard', 'finance', days], queryFn: () => api.get<FinanceSummary>(`${B}/finance/summary`, range), enabled: can('finance.view') });
  const fs = fin.data?.byCurrency.find((c) => c.currency === mainCurrency);
  const unread = useQuery({ queryKey: ['notifications', 'unread'], queryFn: () => api.get<{ unread: number }>(`${B}/notifications/unread-count`), refetchInterval: 60_000 });
  const owed = sumIn(d?.receivables, mainCurrency);
  const attention = [
    d && d.newBookings > 0 && can('bookings.view') && { to: '/bookings?status=NEW', icon: <CalendarClock />, tone: 'text-[#1D4ED8] bg-[#DBEAFE]', text: `${d.newBookings} yeni rezervasiya sorğusu təsdiq gözləyir` },
    d && owed > 0 && can('finance.view') && { to: '/finance', icon: <AlertCircle />, tone: 'text-[#B91C1C] bg-[#FEE2E2]', text: `${formatMoney(owed, mainCurrency)} ödənilməmiş qalıq var` },
    (unread.data?.unread ?? 0) > 0 && { to: '/notifications', icon: <Bell />, tone: 'text-[#6D28D9] bg-[#EDE9FE]', text: `${unread.data!.unread} oxunmamış bildiriş` },
  ].filter(Boolean) as { to: string; icon: ReactNode; tone: string; text: string }[];

  const quick = [
    can('bookings.create') && { to: '/bookings?new=1', label: 'Yeni rezervasiya', icon: <CalendarCheck size={18} /> },
    can('services.create') && { to: '/services?new=1', label: 'Yeni xidmət', icon: <Route size={18} /> },
    can('customers.create') && { to: '/customers?new=1', label: 'Yeni müştəri', icon: <UserPlus size={18} /> },
    can('finance.manage') && { to: '/finance?tab=expenses&new=1', label: 'Xərc əlavə et', icon: <Receipt size={18} /> },
  ].filter(Boolean) as { to: string; label: string; icon: ReactNode }[];

  const profit = sumIn(d?.revenue, mainCurrency) - sumIn(d?.expenses, mainCurrency);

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

      {quick.length > 0 && (
        <nav aria-label="Tez əməliyyatlar" className="mb-6 flex flex-wrap gap-3">
          {quick.map((q) => <Link key={q.to} to={q.to} className={buttonClass('secondary', 'md')}><span className="mr-2 inline-flex text-primary">{q.icon}</span>{q.label}</Link>)}
        </nav>
      )}

      {cur.isError && !d ? (
        <Card padded={false}><EmptyState kind="error" description={errorMessage(cur.error)} action={<Button variant="secondary" onClick={() => void cur.refetch()}>Yenidən yüklə</Button>} /></Card>
      ) : (
        <div className={`flex flex-col gap-6 transition-opacity ${cur.isFetching && d ? 'opacity-70' : ''}`}>
          {attention.length > 0 && (
            <div className="flex flex-wrap gap-x-8 gap-y-3 rounded-card border border-line bg-white px-5 py-4">
              {attention.map((a, i) => (
                <Link key={i} to={a.to} className="group flex items-center gap-3">
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-control [&>svg]:size-[18px] ${a.tone}`} aria-hidden="true">{a.icon}</span>
                  <p className="type-p-body text-fg group-hover:text-primary">{a.text}</p>
                  <ArrowRight size={16} className="text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
                </Link>
              ))}
            </div>
          )}

          {/* headline numbers */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <DashLink to={can('reports.view') ? '/reports' : null}><StatCard className="animate-slide-up" loading={!d} tone="orange" icon={<Wallet />} label="Satış" value={d ? salesNow : null} format={money} delta={p ? pct(salesNow, sumIn(p.sales, mainCurrency)) : null} caption="əvvəlki dövrə nisbətən" spark={salesSpark} /></DashLink>
            <DashLink to={can('finance.view') ? '/finance?tab=payments' : null}><StatCard className="animate-slide-up [animation-delay:60ms]" loading={!d} tone="teal" icon={<CircleDollarSign />} label="Daxil olan ödənişlər" value={d ? revenueNow : null} format={money} delta={p ? pct(revenueNow, sumIn(p.revenue, mainCurrency)) : null} caption={collected !== null ? `satışın ${collected}%-i ödənilib` : 'əvvəlki dövrə nisbətən'}
              extra={collected !== null ? <div className="mt-2 h-1.5 rounded-full bg-page-alt" role="presentation"><div className="h-1.5 rounded-full transition-[width] duration-700" style={{ width: `${collected}%`, background: categorical[2] }} /></div> : undefined} /></DashLink>
            <DashLink to={can('bookings.view') ? '/bookings' : null}><StatCard className="animate-slide-up [animation-delay:120ms]" loading={!d} tone="blue" icon={<CalendarCheck />} label="Rezervasiyalar" value={d ? d.bookings : null} format={formatNumber} delta={p ? pct(d?.bookings ?? 0, p.bookings) : null} caption={d ? `${d.newBookings} yeni, ${d.confirmedBookings} təsdiqlənib` : undefined} spark={bookingSpark} /></DashLink>
            <DashLink to={can('finance.view') ? '/finance' : null}><StatCard className="animate-slide-up [animation-delay:180ms]" loading={!d} tone="pink" icon={<AlertCircle />} label="Qalıq borc" value={d ? sumIn(d.receivables, mainCurrency) : null} format={money} caption="bütün dövrlər üzrə ödənilməmiş məbləğ" deltaGoodWhen="down" /></DashLink>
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

          {/* status and finance */}
          <div className="grid gap-6 xl:grid-cols-2">
            {can('reports.view') && (
              <Section center title="Rezervasiya statusları" description="Dövr üzrə vəziyyət" action={<Link to="/reports" className="type-p-body inline-flex items-center gap-1 font-semibold text-primary hover:underline">Hesabata bax<ArrowRight size={14} aria-hidden="true" /></Link>}>
                {statuses.isLoading ? <Skeleton className="h-52 w-full" /> : statusData.every((s) => s.value === 0) ? <p className="type-p-body text-fg-2">Seçilmiş dövrdə rezervasiya yoxdur.</p> : <Donut label="Rezervasiya statusları" slices={statusData} centerLabel="rezervasiya" size={176} stacked />}
              </Section>
            )}
            {can('finance.view') && (
              <Section title="Maliyyə" description={`Seçilmiş dövr, ${mainCurrency}`} action={<Link to="/finance" className="type-p-body inline-flex items-center gap-1 font-semibold text-primary hover:underline">Maliyyəyə keç<ArrowRight size={14} aria-hidden="true" /></Link>}>
                {!d ? <Skeleton className="h-40 w-full" /> : (
                  <div className="flex flex-1 flex-col gap-5">
                    <dl className="grid gap-3">
                      <div className="flex items-center justify-between gap-4 rounded-control bg-page-alt/70 px-4 py-3"><dt className="type-p-body text-fg-2">Gəlir</dt><dd className="num text-lg font-bold text-fg">{money(revenueNow)}</dd></div>
                      <div className="flex items-center justify-between gap-4 rounded-control bg-page-alt/70 px-4 py-3"><dt className="type-p-body text-fg-2">Xərclər</dt><dd className="num text-lg font-bold text-fg">{money(sumIn(d.expenses, mainCurrency))}</dd></div>
                      <div className="flex items-center justify-between gap-4 rounded-control bg-[#DCFCE7]/60 px-4 py-3"><dt className="type-p-body flex items-center gap-2 text-fg-2"><TrendingUp size={16} aria-hidden="true" />Mənfəət</dt><dd className={`num text-lg font-bold ${profit < 0 ? 'text-danger' : 'text-success'}`}>{money(profit)}</dd></div>
                    </dl>
                    <div>
                      <div className="mb-1.5 flex items-baseline justify-between text-sm"><span className="text-fg-2">Xərclərin gəlirə nisbəti</span><span className="num font-bold text-fg">{revenueNow > 0 ? Math.min(100, Math.round((sumIn(d.expenses, mainCurrency) / revenueNow) * 100)) : 0}%</span></div>
                      <div className="h-2 rounded-full bg-page-alt" role="presentation"><div className="h-2 rounded-full transition-[width] duration-700" style={{ width: `${revenueNow > 0 ? Math.min(100, (sumIn(d.expenses, mainCurrency) / revenueNow) * 100) : 0}%`, background: categorical[0] }} /></div>
                    </div>
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5">
                      {([['Debitor borcu', owed], ['Qaytarmalar', fs?.refunds ?? 0], ['Ödənilməli komissiya', fs?.commissionDue ?? 0], ['Gözləyən komissiya', fs?.commissionPending ?? 0]] as const).map(([label, v]) => (
                        <div key={label}><dt className="type-caption text-muted">{label}</dt><dd className="num text-base font-bold text-fg">{fin.isLoading && label !== 'Debitor borcu' ? '…' : money(v)}</dd></div>
                      ))}
                    </dl>
                  </div>
                )}
              </Section>
            )}
          </div>

          {/* activity and departures */}
          <div className="grid gap-6 xl:grid-cols-2">
            <Section title="Son fəaliyyətlər" action={<Link to="/notifications" className="type-p-body inline-flex items-center gap-1 font-semibold text-primary hover:underline">Bildirişlər<ArrowRight size={14} aria-hidden="true" /></Link>}>
              {!d ? <Skeleton className="h-40 w-full" /> : d.recent.filter((a) => a.type !== 'lead.created').length === 0 ? <p className="type-p-body text-fg-2">Hələlik fəaliyyət yoxdur.</p> : (
                <ol className="relative flex flex-1 flex-col justify-between gap-4 before:absolute before:bottom-5 before:left-5 before:top-5 before:w-px before:bg-line">
                  {d.recent.filter((a) => a.type !== 'lead.created').slice(0, 5).map((a, i) => {
                    const m = activityMeta[a.type] ?? { label: a.type, icon: <Route />, bg: 'bg-page-alt', fg: 'text-fg-2' };
                    return (
                      <li key={i} className="relative">
                        <ActivityRow to={notificationTarget(a.link)} className="relative flex items-start gap-4">
                        <span className={`relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full ring-4 ring-white [&>svg]:size-5 ${m.bg} ${m.fg}`} aria-hidden="true">{m.icon}</span>
                        <div className="min-w-0 flex-1 pt-0.5">
                          <p className="type-p-body font-semibold text-fg">{m.label}</p>
                          <p className="type-p-body truncate text-fg-2">{a.title}</p>
                        </div>
                        <p className="type-caption hidden shrink-0 pt-1 text-muted sm:block">{formatDateTime(a.at)}</p>
                        </ActivityRow>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Section>
            <Section title="Yaxınlaşan səfərlər" description="Doluluq: rezerv olunmuş yer / ümumi yer" action={can('services.view') ? <Link to="/services" className="type-p-body inline-flex items-center gap-1 font-semibold text-primary hover:underline">Xidmətlər<ArrowRight size={14} aria-hidden="true" /></Link> : undefined}>
              {!d ? <Skeleton className="h-52 w-full" /> : d.upcoming.length === 0 ? <EmptyState compact kind="empty" title="Səfər yoxdur" description="Yeni tarix əlavə etdikdə burada görünəcək." /> : (
                <ul className="flex flex-1 flex-col justify-between divide-y divide-line">
                  {d.upcoming.slice(0, 5).map((u, i) => (
                    <li key={i} className="flex flex-1 items-center">
                      <ActivityRow to={can('services.view') ? `/services/${u.tourId}` : null} className="flex w-full items-center gap-3 py-2">
                      <ProgressRing value={u.capacity ? (u.booked / u.capacity) * 100 : 0} label={`${u.title} doluluğu`} color={u.booked >= u.capacity ? statusColors.success : categorical[0]} />
                      <div className="min-w-0 flex-1">
                        <p className="type-p-body truncate font-semibold text-fg">{u.title}</p>
                        <p className="type-caption text-muted">{formatDate(u.date)}</p>
                      </div>
                      <p className="num type-p-body shrink-0 text-fg-2">{u.booked}<span className="text-muted"> / {u.capacity}</span></p>
                      </ActivityRow>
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
