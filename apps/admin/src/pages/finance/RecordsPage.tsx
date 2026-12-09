import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, DataTable, DatePicker, Field, Input, PageHeader, Pagination, Select, Textarea, Toolbar, formatDate, formatMoney, useToast, type Column } from '@aztrip/ui';
import type { Page } from '@aztrip/api';
import { useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { ExportButton } from '../../components/ExportButton';
import { FormDialog, num, useSubmit } from '../../components/FormDialog';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { commissionStatusLabels } from '../../lib/labels';
import type { AdminCompanyRow, CommissionRecord } from '../../lib/types';

const actions: [string, string, string][] = [
  ['UPHOLD', 'Qüvvədə saxla', 'Şirkətin etirazı rədd edilir, komissiya olduğu kimi qalır.'],
  ['ADJUST', 'Məbləği düzəlt', 'Komissiya yeni məbləğlə qüvvədə qalır.'],
  ['REVERSE', 'Komissiyanı ləğv et', 'Komissiya silinir. Ödəniş edilmiş qeydlər ləğv edilə bilməz.'],
];

function ResolveDialog({ rec, onClose, onDone }: { rec: CommissionRecord; onClose: () => void; onDone: () => void }) {
  const [action, setAction] = useState('UPHOLD');
  const [amount, setAmount] = useState(String(rec.amount));
  const [note, setNote] = useState('');
  const newAmount = num(amount);
  const { m, error, errors, run } = useSubmit(
    () => api.post(`${A}/commission/records/${rec.id}/resolve`, { action, newAmount: action === 'ADJUST' ? newAmount : null, note: note.trim() || null }),
    () => { onDone(); onClose(); },
  );
  const valid = action !== 'ADJUST' || (newAmount !== null && newAmount >= rec.paidAmount);
  return (
    <FormDialog title="Mübahisəyə qərar" description={`${rec.companyName}, ${rec.bookingCode}`} onClose={onClose} formId="resolve-form" onSubmit={(e) => run(e, valid)} loading={m.isPending} submitLabel="Qərarı qeyd et" error={error}>
      <Alert tone="info" title="Şirkətin etirazı">{rec.disputeNote ?? 'Qeyd yoxdur'}</Alert>
      <Field label="Qərar"><Select value={action} onChange={(e) => setAction(e.target.value)}>{actions.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
      <p className="type-caption text-muted">{actions.find(([v]) => v === action)?.[2]}</p>
      {action === 'ADJUST' && (
        <Field label={`Yeni məbləğ, ${rec.currency}`} required error={errors.newAmount} helper={`İndiki: ${formatMoney(rec.amount, rec.currency)}. Ödənilmiş: ${formatMoney(rec.paidAmount, rec.currency)}`}>
          <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
        </Field>
      )}
      <Field label="Qeyd"><Textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
    </FormDialog>
  );
}

export function RecordsPage() {
  const { can } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [resolving, setResolving] = useState<CommissionRecord | null>(null);
  const companies = useQuery({ queryKey: ['companies', 'options'], queryFn: () => api.get<Page<AdminCompanyRow>>(`${A}/companies`, { status: 'APPROVED', size: 100 }), staleTime: 60_000 });
  const list = useQuery({ queryKey: ['commission', 'records', status, companyId, from, to, page], queryFn: () => api.get<Page<CommissionRecord>>(`${A}/commission/records`, { status, companyId, from, to, page, size: 10 }), placeholderData: (p) => p });
  const manage = can('platform.settlements.manage');

  const columns: Column<CommissionRecord>[] = [
    { key: 'booking', header: 'Rezervasiya', className: 'whitespace-nowrap', cell: (r) => <div className="py-1.5"><p className="num font-semibold text-fg">{r.bookingCode}</p><p className="type-caption text-muted">{formatDate(r.createdAt)}</p></div> },
    { key: 'company', header: 'Şirkət', hideOnMobile: true, cell: (r) => <span className="text-fg-2">{r.companyName}</span> },
    { key: 'base', header: 'Baza', align: 'right', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="num text-fg-2">{formatMoney(r.baseAmount, r.currency)}</span> },
    { key: 'percent', header: 'Faiz', align: 'right', hideOnMobile: true, cell: (r) => <span className="num text-fg-2">{r.percent}%</span> },
    { key: 'amount', header: 'Komissiya', align: 'right', className: 'whitespace-nowrap', cell: (r) => <span className="num font-semibold text-fg">{formatMoney(r.amount, r.currency)}</span> },
    { key: 'paid', header: 'Ödənilib', align: 'right', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="num text-fg-2">{formatMoney(r.paidAmount, r.currency)}</span> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => { const s = commissionStatusLabels[r.status]; return <StatusPill tone={s?.tone ?? 'neutral'} size="sm">{s?.label ?? r.status}</StatusPill>; } },
    { key: 'stl', header: 'Hesablaşma', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => (r.settlementId ? <Link to={`/finance/settlements/${r.settlementId}`} className="font-semibold text-primary hover:underline" onClick={(e) => e.stopPropagation()}>Aç</Link> : <span className="text-muted">—</span>) },
    ...(manage ? [{ key: 'act', header: '', align: 'right' as const, className: 'whitespace-nowrap', cell: (r: CommissionRecord) => (r.status === 'DISPUTED' ? <Button size="sm" onClick={() => setResolving(r)}>Qərar ver</Button> : null) }] : []),
  ];
  const data = list.data;
  return (
    <>
      <PageHeader title="Komissiya qeydləri" description="Hər marketplace rezervasiyası üçün hesablanan komissiya." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Maliyyə' }, { label: 'Komissiya qeydləri' }]} actions={<ExportButton name="commission-records" filters={{ status, companyId, from, to }} />} />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <Select className="w-52" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Bütün statuslar</option>
              {Object.entries(commissionStatusLabels).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}
            </Select>
            <Select className="w-52" aria-label="Şirkət" value={companyId} onChange={(e) => { setCompanyId(e.target.value); setPage(1); }}>
              <option value="">Bütün şirkətlər</option>
              {companies.data?.items.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}
            </Select>
            <div className="w-44"><DatePicker value={from} onChange={(v) => { setFrom(v); setPage(1); }} placeholder="Başlanğıc" label="Başlanğıc tarix" /></div>
            <div className="w-44"><DatePicker value={to} min={from ?? undefined} onChange={(v) => { setTo(v); setPage(1); }} placeholder="Son tarix" label="Son tarix" /></div>
          </Toolbar>
          <DataTable caption="Komissiya qeydləri" columns={columns} rows={data?.items} rowKey={(r) => r.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(status || companyId || from || to)} />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
      {resolving && <ResolveDialog rec={resolving} onClose={() => setResolving(null)} onDone={() => { void qc.invalidateQueries({ queryKey: ['commission'] }); void qc.invalidateQueries({ queryKey: ['settlements'] }); toast.show({ tone: 'success', title: 'Qərar qeyd olundu' }); }} />}
    </>
  );
}
