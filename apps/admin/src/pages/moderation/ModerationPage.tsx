import { useQuery } from '@tanstack/react-query';
import { Card, DataTable, PageHeader, Pagination, SearchInput, Select, Toolbar, formatDateTime, useDebounced, type Column } from '@aztrip/ui';
import type { Page } from '@aztrip/api';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { moderationStatusLabels, moderationStatusTone } from '../../lib/labels';
import type { ModerationRow } from '../../lib/types';

export function ModerationPage() {
  const nav = useNavigate();
  const [status, setStatus] = useState('PENDING');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q, 300);
  const list = useQuery({
    queryKey: ['moderation', 'list', status, dq, page],
    queryFn: () => api.get<Page<ModerationRow>>(`${A}/moderation`, { status, q: dq, page, size: 10 }),
    placeholderData: (p) => p,
  });

  const columns: Column<ModerationRow>[] = [
    {
      key: 'tour', header: 'Tur',
      cell: (r) => (
        <div className="min-w-0 py-1.5">
          <p className="truncate font-semibold text-fg">{r.tourTitle}</p>
          <p className="type-caption truncate text-muted">{r.companyName}</p>
        </div>
      ),
    },
    { key: 'kind', header: 'Növ', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{r.resubmission ? 'Yenidən göndərilib' : 'İlk göndəriş'}</span> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => <StatusPill tone={moderationStatusTone[r.status] ?? 'neutral'} size="sm">{moderationStatusLabels[r.status] ?? r.status}</StatusPill> },
    { key: 'submitted', header: 'Göndərilib', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{formatDateTime(r.submittedAt)}</span> },
    { key: 'reviewed', header: 'Qərar', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{r.reviewedAt ? formatDateTime(r.reviewedAt) : '—'}</span> },
  ];
  const data = list.data;
  return (
    <>
      <PageHeader title="Tur moderasiyası" description="Şirkətlərin yayım üçün göndərdiyi turlar. Ən köhnə sorğu birinci gəlir." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Moderasiya' }]} />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <SearchInput className="w-full sm:w-80" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Tur və ya şirkət adı" label="Tur axtarışı" />
            <Select className="w-56" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              {Object.entries(moderationStatusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Toolbar>
          <DataTable caption="Moderasiya növbəsi" columns={columns} rows={data?.items} rowKey={(r) => r.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(dq) || status !== 'PENDING'}
            onRowClick={(r) => nav(`/moderation/${r.tourId}`)} />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
    </>
  );
}
