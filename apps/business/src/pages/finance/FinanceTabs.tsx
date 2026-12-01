import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, Checkbox, ConfirmDialog, DataTable, Dialog, Donut, EmptyState, Field, FormStack, IconButton, Pagination, SearchInput, SegmentedControl, Select, Skeleton, Textarea, Toolbar, categorical, formatDate, formatDateTime, formatMoney, formatNumber, useDebounced, useToast, type Column, type DateRange } from '@aztrip/ui';
import type { CommissionRow, CurrencySummary, ExpenseView, FinanceSummary, Page, PaymentRow, ReportRow, SettlementRow } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Banknote, Download, HandCoins, Landmark, Pencil, Plus, ReceiptText, Trash2, TrendingUp, Undo2, Wallet } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { api, B } from '../../lib/api';
import { saveBlob } from '../../lib/download';
import { commissionStatus, expenseCategories, expenseLabel, methodLabel, paymentMethods, settlementStatus } from '../../lib/labels';
import { ExpenseDialog } from './ExpenseDialog';

const range = (r: DateRange) => ({ from: r.from ?? undefined, to: r.to ?? undefined });

function Tile({ icon, label, value, caption, tone }: { icon: ReactNode; label: string; value: string; caption?: string; tone?: 'primary' | 'danger' | 'success' }) {
  const color = tone === 'primary' ? 'text-primary' : tone === 'danger' ? 'text-danger' : tone === 'success' ? 'text-success' : 'text-fg';
  return (
    <Card>
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C] [&>svg]:size-5" aria-hidden="true">{icon}</span>
        <div className="min-w-0"><p className="type-caption text-muted">{label}</p><p className={`num break-words text-xl font-bold ${color}`}>{value}</p>{caption && <p className="type-caption text-muted">{caption}</p>}</div>
      </div>
    </Card>
  );
}

// ------------------------------------------------------------------ overview
export function OverviewTab({ period }: { period: DateRange }) {
  const [cur, setCur] = useState<string | null>(null);
  const summary = useQuery({ queryKey: ['finance', 'summary', period], queryFn: () => api.get<FinanceSummary>(`${B}/finance/summary`, range(period)) });
  const byCat = useQuery({ queryKey: ['finance', 'expenses-by-category', period], queryFn: () => api.get<ReportRow[]>(`${B}/reports/expenses`, range(period)) });

  if (summary.isLoading) return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /><Skeleton className="h-24" /></div>;
  if (summary.isError || !summary.data) return <Alert tone="danger" title="Maliyyə icmalı yüklənmədi">{errorMessage(summary.error)}</Alert>;

  const list = summary.data.byCurrency;
  const empty: CurrencySummary = { currency: 'AZN', revenue: 0, refunds: 0, expenses: 0, profit: 0, receivables: 0, commissionDue: 0, commissionPending: 0 };
  const s = list.find((x) => x.currency === cur) ?? list[0] ?? empty;
  const m = (n: number) => formatMoney(n, s.currency);
  const slices = (byCat.data ?? []).filter((r) => r.currency === s.currency && r.amount > 0).map((r, i) => ({ label: expenseLabel(r.key), value: r.amount, color: categorical[i % categorical.length]! }));

  return (
    <div className="flex flex-col gap-6">
      {list.length > 1 && <SegmentedControl label="Valyuta" value={s.currency} onChange={setCur} options={list.map((x) => ({ value: x.currency, label: x.currency }))} />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile icon={<Banknote />} label="Gəlir" value={m(s.revenue)} caption="seçilən dövrdə qəbul edilən ödənişlər" />
        <Tile icon={<ReceiptText />} label="Xərclər" value={m(s.expenses)} />
        <Tile icon={<TrendingUp />} label="Mənfəət" value={m(s.profit)} tone={s.profit < 0 ? 'danger' : 'success'} caption="gəlir, qaytarma və xərclər arasında fərq" />
        <Tile icon={<Wallet />} label="Debitor borcu" value={m(s.receivables)} tone={s.receivables > 0 ? 'primary' : undefined} caption="müştərilərdən alınacaq" />
      </div>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card>
          <h2 className="type-p-section mb-1 text-fg">AzTrip ilə hesablaşma</h2>
          <p className="type-p-body mb-4 text-fg-2">Marketplace rezervasiyalarından hesablanan komissiya.</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-control bg-page-alt/70 px-4 py-3"><p className="type-caption text-muted">Ödənilməli komissiya</p><p className="num text-lg font-bold text-fg">{m(s.commissionDue)}</p></div>
            <div className="rounded-control bg-page-alt/70 px-4 py-3"><p className="type-caption text-muted">Gözləyən komissiya</p><p className="num text-lg font-bold text-fg">{m(s.commissionPending)}</p></div>
            <div className="rounded-control bg-page-alt/70 px-4 py-3"><p className="type-caption text-muted">Qaytarmalar</p><p className="num text-lg font-bold text-fg">{m(s.refunds)}</p></div>
          </div>
          <Link to="/finance/commission" className="type-p-body mt-4 inline-block font-semibold text-primary hover:underline">Komissiya və hesablaşma siyahısına bax</Link>
        </Card>
        <Card>
          <h2 className="type-p-section mb-1 text-fg">Xərclər kateqoriya üzrə</h2>
          <p className="type-p-body mb-4 text-fg-2">Seçilən dövr, {s.currency}.</p>
          {byCat.isLoading ? <Skeleton className="h-40" /> : slices.length === 0 ? <p className="type-p-body text-fg-2">Bu dövrdə xərc yoxdur.</p> : <Donut label="Xərclər kateqoriya üzrə" slices={slices} centerLabel={`${s.currency} xərc`} centerValue={formatNumber(Math.round(s.expenses))} formatValue={(n) => formatMoney(n, s.currency)} size={150} />}
        </Card>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ payments
export function PaymentsTab({ period }: { period: DateRange }) {
  const [q, setQ] = useState('');
  const [method, setMethod] = useState('');
  const [voided, setVoided] = useState(false);
  const [page, setPage] = useState(1);
  const dq = useDebounced(q, 300);
  const list = useQuery({
    queryKey: ['finance', 'payments', period, dq, method, voided, page],
    queryFn: () => api.get<Page<PaymentRow>>(`${B}/finance/payments`, { ...range(period), q: dq, method, includeVoided: voided || undefined, page, size: 10 }),
    placeholderData: (p) => p,
  });
  const columns: Column<PaymentRow>[] = [
    { key: 'date', header: 'Tarix', className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{formatDateTime(r.paidAt)}</span> },
    { key: 'booking', header: 'Rezervasiya', className: 'whitespace-nowrap', cell: (r) => <Link to={`/bookings/${r.bookingId}`} className="num font-semibold text-fg hover:text-primary" onClick={(e) => e.stopPropagation()}>{r.bookingCode}</Link> },
    { key: 'customer', header: 'Müştəri', hideOnMobile: true, cell: (r) => <span className="text-fg">{r.customerName}</span> },
    { key: 'method', header: 'Üsul', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{methodLabel(r.method)}</span> },
    { key: 'ref', header: 'İstinad', hideOnMobile: true, cell: (r) => <span className="text-fg-2">{r.reference ?? ''}</span> },
    { key: 'amount', header: 'Məbləğ', align: 'right', className: 'whitespace-nowrap', cell: (r) => <span className={`num font-semibold ${r.voided ? 'text-muted line-through' : 'text-fg'}`}>{formatMoney(r.amount, r.currency)}</span> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => (r.voided ? <StatusPill size="sm">Ləğv edilib</StatusPill> : <StatusPill size="sm" tone="success">Qəbul edilib</StatusPill>) },
  ];
  const data = list.data;
  return (
    <>
      <Toolbar>
        <SearchInput className="w-full sm:w-80" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Rezervasiya kodu və ya müştəri" label="Ödəniş axtarışı" />
        <Select className="w-44" aria-label="Ödəniş üsulu" value={method} onChange={(e) => { setMethod(e.target.value); setPage(1); }}><option value="">Bütün üsullar</option>{paymentMethods.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
        <Checkbox label="Ləğv edilənləri göstər" checked={voided} onChange={(e) => { setVoided(e.target.checked); setPage(1); }} />
      </Toolbar>
      <DataTable caption="Ödənişlər" columns={columns} rows={data?.items} rowKey={(r) => r.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(dq || method || voided)} />
      {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
    </>
  );
}

// ------------------------------------------------------------------ expenses
export function ExpensesTab({ period, canManage, canExport }: { period: DateRange; canManage: boolean; canExport: boolean }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [params, setParams] = useSearchParams();
  const [edit, setEditState] = useState<ExpenseView | 'new' | null>(params.get('new') === '1' ? 'new' : null);
  const setEdit = (v: ExpenseView | 'new' | null) => {
    setEditState(v);
    if (v === null && params.has('new')) setParams({}, { replace: true });
  };
  const [del, setDel] = useState<ExpenseView | null>(null);
  const dq = useDebounced(q, 300);
  const list = useQuery({
    queryKey: ['finance', 'expenses', period, dq, category, page],
    queryFn: () => api.get<Page<ExpenseView>>(`${B}/finance/expenses`, { ...range(period), q: dq, category, page, size: 10 }),
    placeholderData: (p) => p,
  });
  const exportCsv = useMutation({
    mutationFn: () => api.download(`${B}/finance/expenses/export`, { ...range(period), category }),
    onSuccess: ({ blob, filename }) => saveBlob(blob, filename || 'expenses.csv'),
    onError: (e) => toast.show({ tone: 'danger', title: 'Yükləmək alınmadı', description: errorMessage(e) }),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`${B}/finance/expenses/${id}`),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['finance'] }); void qc.invalidateQueries({ queryKey: ['dashboard'] }); toast.show({ tone: 'success', title: 'Xərc silindi' }); setDel(null); },
    onError: (e) => { setDel(null); toast.show({ tone: 'danger', title: errorMessage(e) }); },
  });

  const columns: Column<ExpenseView>[] = [
    { key: 'date', header: 'Tarix', className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{formatDate(r.incurredOn)}</span> },
    { key: 'cat', header: 'Kateqoriya', className: 'whitespace-nowrap', cell: (r) => <span className="font-medium text-fg">{expenseLabel(r.category)}</span> },
    { key: 'vendor', header: 'Təchizatçı və təsvir', hideOnMobile: true, cell: (r) => <div className="min-w-0 py-1"><p className="truncate text-fg">{r.vendor ?? 'Göstərilməyib'}</p>{r.description && <p className="type-caption truncate text-muted">{r.description}</p>}</div> },
    { key: 'booking', header: 'Rezervasiya', hideOnMobile: true, cell: (r) => (r.bookingId ? <Link to={`/bookings/${r.bookingId}`} className="num text-fg hover:text-primary" onClick={(e) => e.stopPropagation()}>{r.bookingCode}</Link> : <span className="text-muted">Yoxdur</span>) },
    { key: 'amount', header: 'Məbləğ', align: 'right', className: 'whitespace-nowrap', cell: (r) => <span className="num font-semibold text-fg">{formatMoney(r.amount, r.currency)}</span> },
    ...(canManage ? [{ key: 'actions', header: <span className="sr-only">Əməliyyatlar</span>, align: 'right' as const, width: '96px', cell: (r: ExpenseView) => <div className="flex justify-end"><IconButton label="Redaktə et" onClick={() => setEdit(r)}><Pencil size={16} /></IconButton><IconButton label="Sil" onClick={() => setDel(r)}><Trash2 size={16} /></IconButton></div> }] : []),
  ];
  const data = list.data;
  return (
    <>
      <Toolbar>
        <SearchInput className="w-full sm:w-72" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Təchizatçı və ya təsvir" label="Xərc axtarışı" />
        <Select className="w-48" aria-label="Kateqoriya" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}><option value="">Bütün kateqoriyalar</option>{expenseCategories.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
        <div className="ml-auto flex gap-3">
          {canExport && <Button variant="secondary" iconStart={<Download size={18} />} loading={exportCsv.isPending} onClick={() => exportCsv.mutate()}>CSV yüklə</Button>}
          {canManage && <Button iconStart={<Plus size={18} />} onClick={() => setEdit('new')}>Xərc əlavə et</Button>}
        </div>
      </Toolbar>
      <DataTable caption="Xərclər" columns={columns} rows={data?.items} rowKey={(r) => r.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(dq || category)} />
      {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
      {edit && <ExpenseDialog expense={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      <ConfirmDialog open={del !== null} onClose={() => setDel(null)} onConfirm={() => del && remove.mutate(del.id)} loading={remove.isPending} destructive title="Xərc silinsin?" description={del ? `${expenseLabel(del.category)}, ${formatMoney(del.amount, del.currency)} xərci silinəcək.` : undefined} confirmLabel="Sil" cancelLabel="Geri" />
    </>
  );
}

// ------------------------------------------------------------------ commissions + settlements
function DisputeDialog({ row, onClose }: { row: CommissionRow; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const send = useMutation({
    mutationFn: () => api.post(`${B}/finance/commissions/${row.id}/dispute`, { note: note.trim() }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['finance'] }); toast.show({ tone: 'success', title: 'Etiraz göndərildi' }); onClose(); },
    onError: (e) => setError(errorMessage(e)),
  });
  return (
    <Dialog open onClose={onClose} title="Komissiyaya etiraz et" description={`${row.bookingCode}: ${formatMoney(row.amount, row.currency)}`}
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button loading={send.isPending} disabled={!note.trim()} onClick={() => send.mutate()}>Göndər</Button></>}>
      <FormStack>
        {error && <Alert tone="danger">{error}</Alert>}
        <Field label="Etirazın səbəbi" required helper="AzTrip komandası baxıb cavab verəcək"><Textarea rows={4} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} autoFocus /></Field>
      </FormStack>
    </Dialog>
  );
}

export function CommissionTab({ canManage }: { canManage: boolean }) {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [sPage, setSPage] = useState(1);
  const [dispute, setDispute] = useState<CommissionRow | null>(null);
  const list = useQuery({ queryKey: ['finance', 'commissions', status, page], queryFn: () => api.get<Page<CommissionRow>>(`${B}/finance/commissions`, { status, page, size: 10 }), placeholderData: (p) => p });
  const settlements = useQuery({ queryKey: ['finance', 'settlements', sPage], queryFn: () => api.get<Page<SettlementRow>>(`${B}/finance/settlements`, { page: sPage, size: 10 }), placeholderData: (p) => p });

  const columns: Column<CommissionRow>[] = [
    { key: 'booking', header: 'Rezervasiya', className: 'whitespace-nowrap', cell: (r) => <Link to={`/bookings/${r.bookingId}`} className="num font-semibold text-fg hover:text-primary" onClick={(e) => e.stopPropagation()}>{r.bookingCode}</Link> },
    { key: 'service', header: 'Xidmət', hideOnMobile: true, cell: (r) => <span className="block max-w-[240px] truncate text-fg">{r.serviceTitle}</span> },
    { key: 'base', header: 'Baza', align: 'right', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="num text-fg-2">{formatMoney(r.baseAmount, r.currency)}</span> },
    { key: 'pct', header: 'Faiz', align: 'right', hideOnMobile: true, cell: (r) => <span className="num text-fg-2">{r.percent}%</span> },
    { key: 'amount', header: 'Komissiya', align: 'right', className: 'whitespace-nowrap', cell: (r) => <div className="py-1"><span className="num font-semibold text-fg">{formatMoney(r.amount, r.currency)}</span>{r.paidAmount > 0 && <p className="type-caption text-muted">Ödənilib: {formatMoney(r.paidAmount, r.currency)}</p>}</div> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => <div className="py-1"><StatusPill size="sm" tone={commissionStatus[r.status]?.tone}>{commissionStatus[r.status]?.label ?? r.status}</StatusPill>{r.disputeNote && <p className="type-caption mt-1 max-w-[180px] truncate text-muted" title={r.disputeNote}>{r.disputeNote}</p>}</div> },
    ...(canManage ? [{ key: 'dispute', header: <span className="sr-only">Etiraz</span>, align: 'right' as const, width: '56px', cell: (r: CommissionRow) => (['ACCRUED', 'OVERDUE', 'PARTIALLY_PAID'].includes(r.status) ? <IconButton label="Etiraz et" onClick={() => setDispute(r)}><Undo2 size={16} /></IconButton> : null) }] : []),
  ];
  const sColumns: Column<SettlementRow>[] = [
    { key: 'code', header: 'Hesablaşma', className: 'whitespace-nowrap', cell: (r) => <span className="num font-semibold text-fg">{r.code}</span> },
    { key: 'period', header: 'Dövr', className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{formatDate(r.periodStart)} – {formatDate(r.periodEnd)}</span> },
    { key: 'due', header: 'Son ödəniş tarixi', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => (r.dueDate ? <span className="text-fg-2">{formatDate(r.dueDate)}</span> : <span className="text-muted">Göstərilməyib</span>) },
    { key: 'total', header: 'Cəmi', align: 'right', className: 'whitespace-nowrap', cell: (r) => <span className="num font-semibold text-fg">{formatMoney(r.total, r.currency)}</span> },
    { key: 'paid', header: 'Ödənilib', align: 'right', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="num text-fg-2">{formatMoney(r.paid, r.currency)}</span> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => <StatusPill size="sm" tone={settlementStatus[r.status]?.tone}>{settlementStatus[r.status]?.label ?? r.status}</StatusPill> },
  ];
  const d = list.data;
  const sd = settlements.data;
  return (
    <div className="flex flex-col gap-8">
      <section>
        <div className="mb-3 flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C]" aria-hidden="true"><HandCoins size={20} /></span><div><h2 className="type-p-section text-fg">Komissiyalar</h2><p className="type-p-body text-fg-2">Marketplace rezervasiyaları üzrə AzTrip komissiyası.</p></div></div>
        <Toolbar>
          <Select className="w-52" aria-label="Komissiya statusu" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">Bütün statuslar</option>{Object.entries(commissionStatus).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}</Select>
        </Toolbar>
        <DataTable caption="Komissiyalar" columns={columns} rows={d?.items} rowKey={(r) => r.id} loading={list.isLoading} error={list.isError && !d} onRetry={() => void list.refetch()} filtered={Boolean(status)} />
        {d && <Pagination page={d.page} totalPages={d.totalPages} total={d.totalElements} size={d.size} onPageChange={setPage} />}
      </section>
      <section>
        <div className="mb-3 flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C]" aria-hidden="true"><Landmark size={20} /></span><div><h2 className="type-p-section text-fg">Hesablaşmalar</h2><p className="type-p-body text-fg-2">AzTrip tərəfindən dövr üzrə təqdim edilən hesablar.</p></div></div>
        <DataTable caption="Hesablaşmalar" columns={sColumns} rows={sd?.items} rowKey={(r) => r.id} loading={settlements.isLoading} error={settlements.isError && !sd} onRetry={() => void settlements.refetch()} emptyState={<EmptyState compact title="Hesablaşma hələ təqdim edilməyib" description="AzTrip komissiya hesabını dövr bitəndən sonra göndərir." />} />
        {sd && <Pagination page={sd.page} totalPages={sd.totalPages} total={sd.totalElements} size={sd.size} onPageChange={setSPage} />}
      </section>
      {dispute && <DisputeDialog row={dispute} onClose={() => setDispute(null)} />}
    </div>
  );
}
