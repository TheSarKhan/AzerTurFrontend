import { useQuery } from '@tanstack/react-query';
import { Card, DataTable, PageHeader, Pagination, SearchInput, Select, Toolbar, formatDate, formatMoney, useDebounced, type Column } from '@aztrip/ui';
import type { Page } from '@aztrip/api';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { ExportButton } from '../../components/ExportButton';
import { api, A } from '../../lib/api';
import { bookingStatusLabels, bookingStatusTone, paymentStatusLabels, sourceLabels } from '../../lib/labels';
import type { AdminBookingRow } from '../../lib/types';

export function BookingsPage() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [source, setSource] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q, 300);
  const list = useQuery({ queryKey: ['bookings', 'list', dq, status, source, page], queryFn: () => api.get<Page<AdminBookingRow>>(`${A}/bookings`, { q: dq, status, source, page, size: 10 }), placeholderData: (p) => p });

  const columns: Column<AdminBookingRow>[] = [
    { key: 'code', header: 'Kod', className: 'whitespace-nowrap', cell: (r) => <span className="num font-semibold text-fg">{r.code}</span> },
    { key: 'service', header: 'Xidmət', cell: (r) => <div className="min-w-0 py-1.5"><p className="truncate font-semibold text-fg">{r.serviceTitle}</p><p className="type-caption truncate text-muted">{r.companyName}</p></div> },
    { key: 'customer', header: 'Müştəri', hideOnMobile: true, cell: (r) => <span className="text-fg-2">{r.customerName}</span> },
    { key: 'source', header: 'Mənbə', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{sourceLabels[r.source] ?? r.source}</span> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => <StatusPill tone={bookingStatusTone[r.status] ?? 'neutral'} size="sm">{bookingStatusLabels[r.status] ?? r.status}</StatusPill> },
    { key: 'pay', header: 'Ödəniş', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => { const p = paymentStatusLabels[r.paymentStatus]; return <StatusPill tone={p?.tone ?? 'neutral'} size="sm">{p?.label ?? r.paymentStatus}</StatusPill>; } },
    { key: 'total', header: 'Məbləğ', align: 'right', className: 'whitespace-nowrap', cell: (r) => <span className="num text-fg">{formatMoney(r.total, r.currency)}</span> },
    { key: 'commission', header: 'Komissiya', align: 'right', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => (r.commissionAmount !== null ? <span className="num text-fg-2">{formatMoney(r.commissionAmount, r.currency)}</span> : <span className="text-muted">—</span>) },
    { key: 'created', header: 'Tarix', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{formatDate(r.createdAt)}</span> },
  ];
  const data = list.data;
  return (
    <>
      <PageHeader title="Rezervasiyalar" description="Marketplace rezervasiyaları. Şirkətlərin daxili rezervasiyaları burada göstərilmir." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Rezervasiyalar' }]}
        actions={<ExportButton name="bookings" filters={{ q: dq, status, source }} />} />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <SearchInput className="w-full sm:w-80" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Kod, müştəri və ya xidmət" label="Rezervasiya axtarışı" />
            <Select className="w-52" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Bütün statuslar</option>
              {Object.entries(bookingStatusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <Select className="w-48" aria-label="Mənbə" value={source} onChange={(e) => { setSource(e.target.value); setPage(1); }}>
              <option value="">Bütün mənbələr</option>
              {Object.entries(sourceLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Toolbar>
          <DataTable caption="Rezervasiyalar" columns={columns} rows={data?.items} rowKey={(r) => r.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(dq || status || source)}
            onRowClick={(r) => nav(`/companies/${r.companyId}`)} />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
    </>
  );
}
