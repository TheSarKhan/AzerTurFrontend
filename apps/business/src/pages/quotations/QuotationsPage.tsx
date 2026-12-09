import { useQuery } from '@tanstack/react-query';
import { Button, Card, DataTable, PageHeader, Pagination, SearchInput, Select, Toolbar, formatDate, formatMoney, useDebounced, type Column, type SortState } from '@aztrip/ui';
import type { Page, QuotationRow } from '@aztrip/api';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { quotationStatusLabels } from '../../lib/labels';

export function amountRange(r: Pick<QuotationRow, 'minTotal' | 'maxTotal' | 'currency'>): string {
  if (r.minTotal === null) return '—';
  if (r.maxTotal === null || r.minTotal === r.maxTotal) return formatMoney(r.minTotal, r.currency);
  return `${formatMoney(r.minTotal, r.currency)} – ${formatMoney(r.maxTotal, r.currency)}`;
}

export function QuotationsPage() {
  const { can } = useAuth();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState<SortState>(null);
  const [page, setPage] = useState(1);
  const dq = useDebounced(q, 300);
  const filters = { q: dq, status };

  const list = useQuery({
    queryKey: ['quotations', 'list', filters, sort, page],
    queryFn: () => api.get<Page<QuotationRow>>(`${B}/quotations`, { ...filters, sort, page, size: 10 }),
    placeholderData: (p) => p,
  });

  const columns: Column<QuotationRow>[] = [
    { key: 'code', header: 'Kod', className: 'whitespace-nowrap', cell: (r) => <span className="num font-semibold text-fg">{r.code}</span> },
    {
      key: 'title', header: 'Təklif', sortKey: 'title',
      cell: (r) => (
        <div className="min-w-0 py-1">
          <p className="truncate font-medium text-fg">{r.title}</p>
          <p className="type-caption truncate text-muted">{r.customerName}</p>
        </div>
      ),
    },
    { key: 'amount', header: 'Məbləğ', align: 'right', className: 'whitespace-nowrap', hideOnMobile: true, cell: (r) => <span className="num font-semibold text-fg">{amountRange(r)}</span> },
    { key: 'valid', header: 'Etibarlıdır', sortKey: 'validUntil', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => (r.validUntil ? formatDate(r.validUntil) : <span className="text-muted">Göstərilməyib</span>) },
    { key: 'created', header: 'Yaradılıb', sortKey: 'createdAt', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => formatDate(r.createdAt) },
    {
      key: 'status', header: 'Status', className: 'whitespace-nowrap',
      cell: (r) => { const s = quotationStatusLabels[r.status]; return <StatusPill size="sm" tone={s?.tone}>{s?.label ?? r.status}</StatusPill>; },
    },
  ];

  const data = list.data;
  return (
    <>
      <PageHeader
        title="Təkliflər"
        description="Müştərilərə PDF və link ilə göndərdiyiniz qiymət təklifləri."
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Təkliflər' }]}
        actions={can('quotations.create') ? <Button iconStart={<Plus size={18} />} onClick={() => nav('/quotations/new')}>Yeni təklif</Button> : undefined}
      />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <SearchInput className="w-full sm:w-80" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Kod, təklif və ya müştəri" label="Təklif axtarışı" />
            <Select className="w-52" aria-label="Təklif statusu" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Bütün statuslar</option>
              {Object.entries(quotationStatusLabels).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}
            </Select>
          </Toolbar>
          <DataTable
            caption="Təkliflər"
            columns={columns}
            rows={data?.items}
            rowKey={(r) => r.id}
            loading={list.isLoading}
            error={list.isError && !data}
            onRetry={() => void list.refetch()}
            filtered={Boolean(dq || status)}
            sort={sort}
            onSortChange={(s) => { setSort(s); setPage(1); }}
            onRowClick={(r) => nav(`/quotations/${r.id}`)}
          />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
    </>
  );
}
