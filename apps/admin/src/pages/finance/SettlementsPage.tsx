import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, DataTable, DatePicker, Field, PageHeader, Pagination, Select, Toolbar, formatDate, formatMoney, useToast, type Column } from '@aztrip/ui';
import type { Page } from '@aztrip/api';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { FormDialog, useSubmit } from '../../components/FormDialog';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { settlementStatusLabels } from '../../lib/labels';
import type { AdminCompanyRow, SettlementRow } from '../../lib/types';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function GenerateDialog({ onClose, onDone }: { onClose: () => void; onDone: (n: number) => void }) {
  const now = new Date();
  const [start, setStart] = useState<string | null>(iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)));
  const [end, setEnd] = useState<string | null>(iso(new Date(now.getFullYear(), now.getMonth(), 0)));
  const [companyId, setCompanyId] = useState('');
  const companies = useQuery({ queryKey: ['companies', 'options'], queryFn: () => api.get<Page<AdminCompanyRow>>(`${A}/companies`, { status: 'APPROVED', size: 100 }), staleTime: 60_000 });
  const { m, error, errors, run } = useSubmit(
    () => api.post<SettlementRow[]>(`${A}/settlements/generate`, { periodStart: start, periodEnd: end, companyId: companyId || null }),
    (rows) => { onDone(rows.length); onClose(); },
  );
  return (
    <FormDialog title="Hesablaşma yarat" description="Dövr üzrə hesablanmış və hələ hesablaşmaya düşməmiş komissiyalar şirkət və valyuta üzrə qaralamaya yığılır." onClose={onClose} formId="generate-form" onSubmit={(e) => run(e, Boolean(start && end))} loading={m.isPending} submitLabel="Yarat" error={error}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Dövrün başlanğıcı" required><DatePicker value={start} onChange={setStart} clearable={false} /></Field>
        <Field label="Dövrün sonu" required error={errors.periodEnd}><DatePicker value={end} min={start ?? undefined} onChange={setEnd} clearable={false} /></Field>
      </div>
      <Field label="Şirkət" helper="Boş qalsa, bütün şirkətlər üçün">
        <Select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
          <option value="">Bütün şirkətlər</option>
          {companies.data?.items.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}
        </Select>
      </Field>
      <Alert tone="info">Qaralama şirkətə görünmür. Yoxlayıb "Təqdim et" edəndən sonra şirkət görür.</Alert>
    </FormDialog>
  );
}

export function SettlementsPage() {
  const { can } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [generating, setGenerating] = useState(false);
  const list = useQuery({ queryKey: ['settlements', 'list', status, page], queryFn: () => api.get<Page<SettlementRow>>(`${A}/settlements`, { status, page, size: 10 }), placeholderData: (p) => p });

  const columns: Column<SettlementRow>[] = [
    { key: 'code', header: 'Kod', className: 'whitespace-nowrap', cell: (r) => <span className="num font-semibold text-fg">{r.code}</span> },
    { key: 'company', header: 'Şirkət', cell: (r) => <div className="min-w-0 py-1.5"><p className="truncate font-semibold text-fg">{r.companyName}</p><p className="type-caption text-muted">{formatDate(r.periodStart)} – {formatDate(r.periodEnd)}</p></div> },
    { key: 'items', header: 'Qeyd', align: 'right', hideOnMobile: true, cell: (r) => r.items },
    { key: 'total', header: 'Cəmi', align: 'right', className: 'whitespace-nowrap', cell: (r) => <span className="num font-semibold text-fg">{formatMoney(r.total, r.currency)}</span> },
    { key: 'paid', header: 'Ödənilib', align: 'right', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="num text-fg-2">{formatMoney(r.paid, r.currency)}</span> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => { const s = settlementStatusLabels[r.status]; return <StatusPill tone={s?.tone ?? 'neutral'} size="sm">{s?.label ?? r.status}</StatusPill>; } },
    { key: 'due', header: 'Son ödəniş', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{r.dueDate ? formatDate(r.dueDate) : '—'}</span> },
  ];
  const data = list.data;
  return (
    <>
      <PageHeader title="Hesablaşmalar" description="Şirkətlərdən komissiyanın toplanması: qaralama, təqdim, ödəniş."
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Maliyyə' }, { label: 'Hesablaşmalar' }]}
        actions={can('platform.settlements.manage') ? <Button iconStart={<Plus size={18} />} onClick={() => setGenerating(true)}>Hesablaşma yarat</Button> : undefined} />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <Select className="w-56" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Bütün statuslar</option>
              {Object.entries(settlementStatusLabels).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}
            </Select>
          </Toolbar>
          <DataTable caption="Hesablaşmalar" columns={columns} rows={data?.items} rowKey={(r) => r.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(status)} onRowClick={(r) => nav(`/finance/settlements/${r.id}`)} />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
      {generating && <GenerateDialog onClose={() => setGenerating(false)} onDone={(n) => { void qc.invalidateQueries({ queryKey: ['settlements'] }); void qc.invalidateQueries({ queryKey: ['commission'] }); toast.show({ tone: n ? 'success' : 'info', title: n ? `${n} qaralama yaradıldı` : 'Dövr üzrə hesablaşmaya düşəcək komissiya tapılmadı' }); }} />}
    </>
  );
}
