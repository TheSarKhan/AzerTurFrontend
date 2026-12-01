import { useMutation, useQuery } from '@tanstack/react-query';
import { Alert, Button, Card, DataTable, DateRangePicker, EmptyState, FunnelBars, MONTHS, PageHeader, SegmentedControl, Select, Skeleton, TrendChart, categorical, formatMoney, formatNumber, toIsoDate, useToast, type Column, type DateRange } from '@aztrip/ui';
import type { ReportRow } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { saveBlob } from '../../lib/download';
import { bookingStatusLabels, commissionStatus, expenseLabel, sourceLabel } from '../../lib/labels';

type Kind = 'sales' | 'bookings' | 'commission' | 'expenses' | 'customers';
const KINDS: [Kind, string][] = [['sales', 'Satış'], ['bookings', 'Rezervasiyalar'], ['commission', 'Komissiya'], ['expenses', 'Xərclər'], ['customers', 'Yeni müştərilər']];
const GROUPS: [string, string][] = [['month', 'Aylar üzrə'], ['tour', 'Xidmət üzrə'], ['category', 'Kateqoriya üzrə'], ['source', 'Mənbə üzrə'], ['customer', 'Müştəri üzrə']];
const BLURB: Record<Kind, string> = {
  sales: 'Ləğv və rədd edilməyən rezervasiyaların məbləği, yaradılma tarixinə görə.',
  bookings: 'Rezervasiyalar status üzrə: say və cəmi məbləğ.',
  commission: 'AzTrip komissiyası aylar və statuslar üzrə.',
  expenses: 'Seçilən dövrdəki xərclər kateqoriya üzrə.',
  customers: 'Hər ay müştəri bazasına əlavə olunanların sayı.',
};

const COUNT_LABEL: Record<Kind, string> = { sales: 'Rezervasiya sayı', bookings: 'Rezervasiya sayı', commission: 'Qeyd sayı', expenses: 'Xərc sayı', customers: 'Müştəri sayı' };

/** 13 500 -> 13,5K, so axis ticks fit the narrow Y axis on one line. */
const compact = (n: number) => (n >= 1_000_000 ? `${String(Math.round(n / 100_000) / 10).replace('.', ',')}M` : n >= 1000 ? `${String(Math.round(n / 100) / 10).replace('.', ',')}K` : formatNumber(n));

const monthName = (k: string) => { const m = /^(\d{4})-(\d{2})$/.exec(k); return m ? `${MONTHS[Number(m[2]) - 1]} ${m[1]}` : k; };
const shortMonth = (k: string) => { const m = /^(\d{4})-(\d{2})$/.exec(k); return m ? `${MONTHS[Number(m[2]) - 1]!.slice(0, 3)} ${m[1]!.slice(2)}` : k; };

function defaultRange(): DateRange {
  const now = new Date();
  return { from: toIsoDate(new Date(now.getFullYear(), now.getMonth() - 5, 1)), to: toIsoDate(now) };
}

export function ReportsPage() {
  const { can } = useAuth();
  const toast = useToast();
  const [kind, setKind] = useState<Kind>('sales');
  const [groupBy, setGroupBy] = useState('month');
  const [period, setPeriod] = useState<DateRange>(defaultRange);
  const [cur, setCur] = useState<string | null>(null);
  const group = kind === 'sales' ? groupBy : undefined;
  const params = { groupBy: group, from: period.from ?? undefined, to: period.to ?? undefined };

  const q = useQuery({ queryKey: ['reports', kind, group, period], queryFn: () => api.get<ReportRow[]>(`${B}/reports/${kind}`, params), placeholderData: (p) => p });
  const exportCsv = useMutation({
    mutationFn: () => api.download(`${B}/reports/${kind}/export`, params),
    onSuccess: ({ blob, filename }) => saveBlob(blob, filename || `${kind}.csv`),
    onError: (e) => toast.show({ tone: 'danger', title: 'Yükləmək alınmadı', description: errorMessage(e) }),
  });

  const countOnly = kind === 'customers';
  const timeBased = (kind === 'sales' && groupBy === 'month') || kind === 'customers' || kind === 'commission';
  const labelOf = (r: ReportRow) => {
    if (kind === 'bookings') return bookingStatusLabels[r.key] ?? r.label;
    if (kind === 'expenses') return expenseLabel(r.key);
    if (kind === 'customers' || (kind === 'sales' && groupBy === 'month')) return monthName(r.key);
    if (kind === 'sales' && groupBy === 'source') return sourceLabel(r.key);
    if (kind === 'commission') return `${monthName(r.key)}, ${commissionStatus[r.label]?.label ?? r.label}`;
    return r.label || r.key;
  };

  const rows = q.data ?? [];
  const currencies = useMemo(() => [...new Set(rows.map((r) => r.currency))], [rows]);
  const currency = cur && currencies.includes(cur) ? cur : (currencies.includes('AZN') ? 'AZN' : currencies[0] ?? 'AZN');
  const shown = rows.filter((r) => r.currency === currency);
  const value = (r: ReportRow) => (countOnly ? r.count : r.amount);
  const fmt = (n: number) => (countOnly ? formatNumber(n) : formatMoney(n, currency));
  const total = shown.reduce((a, r) => a + value(r), 0);
  const totalCount = shown.reduce((a, r) => a + r.count, 0);

  // chart data: months stay chronological, categories rank by value
  const chart = useMemo(() => {
    if (timeBased) {
      const byKey = new Map<string, number>();
      for (const r of shown) byKey.set(r.key, (byKey.get(r.key) ?? 0) + (countOnly ? r.count : r.amount));
      return [...byKey.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => ({ label: shortMonth(k), title: monthName(k), value: v }));
    }
    return [...shown].sort((a, b) => value(b) - value(a)).slice(0, 8).map((r, i) => ({ label: labelOf(r), value: value(r), color: categorical[i % categorical.length]! }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, timeBased, countOnly, kind, groupBy]);

  const columns: Column<ReportRow>[] = [
    { key: 'label', header: kind === 'sales' ? GROUPS.find(([v]) => v === groupBy)![1].replace(' üzrə', '') : 'Göstərici', cell: (r) => <span className="block max-w-[360px] truncate font-medium text-fg">{labelOf(r)}</span> },
    { key: 'count', header: COUNT_LABEL[kind], align: 'right', cell: (r) => <span className="num text-fg-2">{formatNumber(r.count)}</span> },
    ...(countOnly ? [] : [
      { key: 'amount', header: 'Məbləğ', align: 'right' as const, className: 'whitespace-nowrap', cell: (r: ReportRow) => <span className="num font-semibold text-fg">{formatMoney(r.amount, r.currency)}</span> },
      { key: 'share', header: 'Pay', align: 'right' as const, hideOnMobile: true, cell: (r: ReportRow) => <span className="num text-fg-2">{total > 0 ? `${Math.round((r.amount / total) * 100)}%` : '0%'}</span> },
    ]),
  ];

  return (
    <>
      <PageHeader
        title="Hesabatlar"
        description="Satış, rezervasiya, komissiya və xərclər üzrə hesabatlar."
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Hesabatlar' }]}
        actions={
          <>
            <DateRangePicker value={period} onChange={(r) => r.from && r.to && setPeriod(r)} label="Dövr" placeholder="Dövr seçin" />
            {can('reports.export') && <Button variant="secondary" iconStart={<Download size={18} />} loading={exportCsv.isPending} onClick={() => exportCsv.mutate()}>CSV yüklə</Button>}
          </>
        }
      />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <div className="mb-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <p className="type-p-body min-w-0 flex-1 basis-64 text-fg-2">{BLURB[kind]}</p>
            <Select className="w-52" aria-label="Hesabat növü" value={kind} onChange={(e) => { setKind(e.target.value as Kind); setCur(null); }}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
            {kind === 'sales' && <Select className="w-48" aria-label="Qruplaşdırma" value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>{GROUPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>}
            {currencies.length > 1 && !countOnly && <SegmentedControl label="Valyuta" value={currency} onChange={setCur} options={currencies.map((c) => ({ value: c, label: c }))} />}
          </div>

          {q.isLoading ? <Skeleton className="h-72 w-full" /> : q.isError && !q.data ? <Alert tone="danger" title="Hesabat yüklənmədi">{errorMessage(q.error)}</Alert> : shown.length === 0 ? (
            <EmptyState compact title="Bu dövr üçün məlumat yoxdur" description="Başqa dövr seçin və ya filtrləri dəyişin." />
          ) : (
            <div className="flex flex-col gap-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-control bg-page-alt/70 px-4 py-3"><p className="type-caption text-muted">{countOnly ? 'Cəmi yeni müştəri' : 'Cəmi məbləğ'}</p><p className="num text-xl font-bold text-fg">{fmt(total)}</p></div>
                {!countOnly && <div className="rounded-control bg-page-alt/70 px-4 py-3"><p className="type-caption text-muted">{COUNT_LABEL[kind]}</p><p className="num text-xl font-bold text-fg">{formatNumber(totalCount)}</p></div>}
              </div>

              <div>
                <h2 className="type-p-card mb-3 text-fg">{timeBased ? 'Aylar üzrə dinamika' : 'Ən böyük paylar'}</h2>
                {timeBased ? (
                  <TrendChart key={`${kind}-${groupBy}-${currency}`} label={`${KINDS.find(([v]) => v === kind)![1]}, aylar üzrə`} kind="bar" color={categorical[0]} data={chart as { label: string; value: number; title?: string }[]} formatValue={fmt} formatTick={compact} unit={countOnly ? 'müştəri' : currency} height={240} />
                ) : (
                  <FunnelBars stages={chart as { label: string; value: number; color?: string }[]} formatValue={fmt} />
                )}
              </div>

              <DataTable caption="Hesabat cədvəli" columns={columns} rows={shown} rowKey={(r) => `${r.key}|${r.label}|${r.currency}`} />
            </div>
          )}
        </div>
      </Card>
    </>
  );
}
