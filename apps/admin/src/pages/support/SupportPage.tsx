import { UserRound, Tag, Building2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Card, DataTable, PageHeader, Pagination, SearchInput, Select, Toolbar, formatDateTime, useDebounced, type Column, Facts } from '@aztrip/ui';
import type { Page } from '@aztrip/api';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { requesterTypeLabels, ticketCategoryLabels, ticketStatusLabels, ticketStatusTone } from '../../lib/labels';
import type { TicketRow } from '../../lib/types';

export function SupportPage() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q, 300);
  const list = useQuery({ queryKey: ['support', 'list', dq, status, category, page], queryFn: () => api.get<Page<TicketRow>>(`${A}/support`, { q: dq, status, category, page, size: 10 }), placeholderData: (p) => p });

  const columns: Column<TicketRow>[] = [
    { key: 'code', header: 'Kod', className: 'whitespace-nowrap', cell: (r) => <span className="num font-semibold text-fg">{r.code}</span> },
    { key: 'subject', header: 'Mövzu', cell: (r) => <div className="min-w-0 py-1.5"><p className="truncate font-semibold text-fg">{r.subject}</p><p className="type-caption text-muted"><Facts items={[[UserRound, r.name], [Tag, requesterTypeLabels[r.requesterType] ?? r.requesterType], [Building2, r.companyName]]} /></p></div> },
    { key: 'category', header: 'Kateqoriya', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{ticketCategoryLabels[r.category] ?? r.category}</span> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => <StatusPill tone={ticketStatusTone[r.status] ?? 'neutral'} size="sm">{ticketStatusLabels[r.status] ?? r.status}</StatusPill> },
    { key: 'assignee', header: 'Məsul', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => (r.assignedName ? <span className="text-fg-2">{r.assignedName}</span> : <span className="text-muted">Təyin edilməyib</span>) },
    { key: 'updated', header: 'Yenilənib', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{formatDateTime(r.updatedAt)}</span> },
  ];
  const data = list.data;
  return (
    <>
      <PageHeader title="Dəstək" description="Müştəri və şirkətlərdən gələn müraciətlər." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Dəstək' }]} />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <SearchInput className="w-full sm:w-80" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Kod, mövzu və ya ad" label="Müraciət axtarışı" />
            <Select className="w-60" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Bütün statuslar</option>
              {Object.entries(ticketStatusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <Select className="w-44" aria-label="Kateqoriya" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
              <option value="">Bütün kateqoriyalar</option>
              {Object.entries(ticketCategoryLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Toolbar>
          <DataTable caption="Dəstək müraciətləri" columns={columns} rows={data?.items} rowKey={(r) => r.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(dq || status || category)} onRowClick={(r) => nav(`/support/${r.id}`)} />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
    </>
  );
}
