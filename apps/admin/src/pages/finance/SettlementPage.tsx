import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, CardHeader, ConfirmDialog, DataTable, DatePicker, DescriptionList, EmptyState, Field, Input, PageHeader, Skeleton, formatDate, formatDateTime, formatMoney, useToast, type Column, Facts } from '@aztrip/ui';
import { errorMessage } from '@aztrip/api';
import { Ban, Banknote, Send, Clock, Hash } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { FormDialog, num, useSubmit } from '../../components/FormDialog';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { commissionStatusLabels, settlementStatusLabels } from '../../lib/labels';
import type { SettlementDetail } from '../../lib/types';

function PayDialog({ id, remaining, currency, onClose, onDone }: { id: string; remaining: number; currency: string; onClose: () => void; onDone: (d: SettlementDetail) => void }) {
  const [amount, setAmount] = useState(String(Math.round(remaining * 100) / 100));
  const [date, setDate] = useState<string | null>(null);
  const [reference, setReference] = useState('');
  const value = num(amount);
  const { m, error, errors, run } = useSubmit(
    () => api.post<SettlementDetail>(`${A}/settlements/${id}/payments`, { amount: value, paidAt: date ? `${date}T12:00:00Z` : null, reference: reference.trim() || null }),
    (d) => { onDone(d); onClose(); },
  );
  return (
    <FormDialog title="Ödəniş qeyd et" description={`Qalıq borc: ${formatMoney(remaining, currency)}`} onClose={onClose} formId="settlement-pay" onSubmit={(e) => run(e, value !== null && value > 0 && value <= remaining + 0.001)} loading={m.isPending} submitLabel="Qeyd et" error={error}>
      <Field label={`Məbləğ, ${currency}`} required error={errors.amount}><Input type="number" min={0.01} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" autoFocus /></Field>
      <Field label="Ödəniş tarixi" helper="Boş qalsa, indiki vaxt"><DatePicker value={date} max={new Date().toISOString().slice(0, 10)} onChange={setDate} /></Field>
      <Field label="İstinad nömrəsi" helper="Köçürmə və ya qəbz nömrəsi"><Input value={reference} maxLength={120} onChange={(e) => setReference(e.target.value)} /></Field>
    </FormDialog>
  );
}

export function SettlementPage() {
  const { id } = useParams();
  const { can } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const [dlg, setDlg] = useState<'issue' | 'cancel' | 'pay' | null>(null);
  const q = useQuery({ queryKey: ['settlements', 'detail', id], queryFn: () => api.get<SettlementDetail>(`${A}/settlements/${id}`), enabled: Boolean(id) });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ['settlements'] }); void qc.invalidateQueries({ queryKey: ['commission'] }); void qc.invalidateQueries({ queryKey: ['dashboard'] }); };
  const fail = (e: unknown) => { setDlg(null); toast.show({ tone: 'danger', title: 'Əməliyyat alınmadı', description: errorMessage(e) }); };
  const issue = useMutation({ mutationFn: () => api.post(`${A}/settlements/${id}/issue`), onSuccess: () => { setDlg(null); refresh(); toast.show({ tone: 'success', title: 'Hesablaşma şirkətə təqdim edildi' }); }, onError: fail });
  const cancel = useMutation({ mutationFn: () => api.delete(`${A}/settlements/${id}`), onSuccess: () => { setDlg(null); refresh(); toast.show({ tone: 'success', title: 'Qaralama ləğv edildi' }); nav('/finance/settlements'); }, onError: fail });

  const d = q.data;
  if (q.isError && !d) return <EmptyState kind="error" title="Hesablaşma yüklənmədi" description={errorMessage(q.error)} />;
  if (!d) return <div className="grid gap-4"><Skeleton className="h-16 w-1/2" /><Skeleton className="h-64 w-full" /></div>;
  const s = d.settlement;
  const st = settlementStatusLabels[s.status];
  const remaining = s.total - s.paid;
  const manage = can('platform.settlements.manage');
  const canPay = manage && ['ISSUED', 'PARTIALLY_PAID', 'OVERDUE', 'DISPUTED'].includes(s.status) && remaining > 0;

  const items: Column<SettlementDetail['items'][number]>[] = [
    { key: 'booking', header: 'Rezervasiya', className: 'whitespace-nowrap', cell: (r) => <div className="py-1.5"><p className="num font-semibold text-fg">{r.bookingCode}</p><p className="type-caption truncate text-muted">{r.serviceTitle}</p></div> },
    { key: 'base', header: 'Baza', align: 'right', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="num text-fg-2">{formatMoney(r.baseAmount, s.currency)}</span> },
    { key: 'percent', header: 'Faiz', align: 'right', hideOnMobile: true, cell: (r) => <span className="num text-fg-2">{r.percent}%</span> },
    { key: 'amount', header: 'Komissiya', align: 'right', className: 'whitespace-nowrap', cell: (r) => <span className="num font-semibold text-fg">{formatMoney(r.amount, s.currency)}</span> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => { const c = commissionStatusLabels[r.status]; return <StatusPill tone={c?.tone ?? 'neutral'} size="sm">{c?.label ?? r.status}</StatusPill>; } },
  ];

  return (
    <>
      <PageHeader title={s.code} description={s.companyName}
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Maliyyə' }, { label: 'Hesablaşmalar', to: '/finance/settlements' }, { label: s.code }]}
        actions={manage ? (
          <>
            {s.status === 'DRAFT' && <Button iconStart={<Send size={18} />} onClick={() => setDlg('issue')} disabled={s.total <= 0}>Təqdim et</Button>}
            {s.status === 'DRAFT' && <Button variant="danger" iconStart={<Ban size={18} />} onClick={() => setDlg('cancel')}>Qaralamanı ləğv et</Button>}
            {canPay && <Button iconStart={<Banknote size={18} />} onClick={() => setDlg('pay')}>Ödəniş qeyd et</Button>}
          </>
        ) : undefined} />
      <div className="mb-6"><StatusPill tone={st?.tone ?? 'neutral'}>{st?.label ?? s.status}</StatusPill></div>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card padded={false} className="overflow-hidden">
          <div className="p-4 md:p-6">
            <CardHeader title="Komissiya qeydləri" description={`${d.items.length} qeyd`} />
            <DataTable caption="Hesablaşmadakı komissiyalar" columns={items} rows={d.items} rowKey={(r) => r.commissionId} />
          </div>
        </Card>
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader title="Xülasə" />
            <DescriptionList items={[
              { label: 'Dövr', value: `${formatDate(s.periodStart)} – ${formatDate(s.periodEnd)}` },
              { label: 'Cəmi', value: <span className="num font-semibold">{formatMoney(s.total, s.currency)}</span> },
              { label: 'Ödənilib', value: <span className="num">{formatMoney(s.paid, s.currency)}</span> },
              { label: 'Qalıq', value: <span className="num font-semibold">{formatMoney(remaining, s.currency)}</span> },
              { label: 'Təqdim edilib', value: s.issuedAt ? formatDateTime(s.issuedAt) : <span className="text-muted">Hələ yox</span> },
              { label: 'Son ödəniş', value: s.dueDate ? formatDate(s.dueDate) : <span className="text-muted">—</span> },
            ]} />
          </Card>
          <Card>
            <CardHeader title="Ödənişlər" />
            {d.payments.length === 0 ? <EmptyState compact kind="empty" title="Ödəniş yoxdur" /> : (
              <ul className="divide-y divide-line">
                {d.payments.map((p) => <li key={p.id} className="flex flex-wrap items-baseline gap-x-3 py-3"><span className="num font-semibold text-fg">{formatMoney(p.amount, s.currency)}</span><span className="type-caption text-muted"><Facts items={[[Clock, formatDateTime(p.paidAt)], [Hash, p.reference]]} /></span></li>)}
              </ul>
            )}
          </Card>
        </div>
      </div>
      {dlg === 'issue' && <ConfirmDialog open onClose={() => setDlg(null)} onConfirm={() => issue.mutate()} loading={issue.isPending} title="Hesablaşma təqdim edilsin?" description={`${s.companyName} ${formatMoney(s.total, s.currency)} məbləğində hesablaşmanı görəcək və ödəniş müddəti başlayacaq.`} confirmLabel="Təqdim et" />}
      {dlg === 'cancel' && <ConfirmDialog open onClose={() => setDlg(null)} onConfirm={() => cancel.mutate()} loading={cancel.isPending} destructive title="Qaralama ləğv edilsin?" description="Komissiya qeydləri hesablaşmadan çıxarılır və növbəti hesablaşmaya düşə bilər." confirmLabel="Ləğv et" />}
      {dlg === 'pay' && <PayDialog id={s.id} remaining={remaining} currency={s.currency} onClose={() => setDlg(null)} onDone={(x) => { qc.setQueryData(['settlements', 'detail', id], x); refresh(); toast.show({ tone: 'success', title: 'Ödəniş qeyd olundu' }); }} />}
    </>
  );
}
