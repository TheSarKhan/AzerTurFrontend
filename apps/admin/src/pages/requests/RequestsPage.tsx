import { useQuery } from '@tanstack/react-query';
import { Card, DataTable, PageHeader, Pagination, SearchInput, Select, Toolbar, formatDateTime, formatNumber, useDebounced, type Column } from '@aztrip/ui';
import type { Page } from '@aztrip/api';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { requestCategoryLabels, requestStatusLabels, requestStatusTone } from '../../lib/labels';
import type { AdminRequestRow } from '../../lib/types';

export function RequestsPage() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q, 300);
  const list = useQuery({ queryKey: ['requests', 'list', dq, status, page], queryFn: () => api.get<Page<AdminRequestRow>>(`${A}/travel-requests`, { q: dq, status, page, size: 10 }), placeholderData: (p) => p });

  const columns: Column<AdminRequestRow>[] = [
    { key: 'code', header: 'Kod', className: 'whitespace-nowrap', cell: (r) => <span className="num font-semibold text-fg">{r.code}</span> },
    { key: 'what', header: 'Sorğu', cell: (r) => <div className="min-w-0 py-1.5"><p className="truncate font-semibold text-fg">{requestCategoryLabels[r.category] ?? r.category}</p><p className="type-caption truncate text-muted">{r.destination ?? 'İstiqamət göstərilməyib'}</p></div> },
    { key: 'contact', header: 'Müştəri', hideOnMobile: true, cell: (r) => <span className="text-fg-2">{r.contactName}</span> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => <StatusPill tone={requestStatusTone[r.status] ?? 'neutral'} size="sm">{requestStatusLabels[r.status] ?? r.status}</StatusPill> },
    { key: 'companies', header: 'Şirkət', align: 'right', hideOnMobile: true, cell: (r) => formatNumber(r.companies) },
    { key: 'offers', header: 'Təklif', align: 'right', cell: (r) => formatNumber(r.offers) },
    { key: 'created', header: 'Tarix', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{formatDateTime(r.createdAt)}</span> },
  ];
  const data = list.data;
  return (
    <>
      <PageHeader title="Səyahət sorğuları" description="Müştərilərin göndərdiyi sorğular və şirkətlərin təklifləri." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Səyahət sorğuları' }]} />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <SearchInput className="w-full sm:w-80" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Kod, müştəri və ya istiqamət" label="Sorğu axtarışı" />
            <Select className="w-52" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Bütün statuslar</option>
              {Object.entries(requestStatusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Toolbar>
          <DataTable caption="Səyahət sorğuları" columns={columns} rows={data?.items} rowKey={(r) => r.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(dq || status)} onRowClick={(r) => nav(`/requests/${r.id}`)} />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
    </>
  );
}
