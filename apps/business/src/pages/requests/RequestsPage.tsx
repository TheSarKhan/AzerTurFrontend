import { useQuery } from '@tanstack/react-query';
import { Card, DataTable, PageHeader, Pagination, Select, Toolbar, formatDate, formatMoney, type Column } from '@aztrip/ui';
import type { Page } from '@aztrip/api';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { api, B } from '../../lib/api';
import { dates, requestState, type RequestRow } from './shared';

export function RequestsPage() {
  const nav = useNavigate();
  const [state, setState] = useState('');
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: ['requests', 'list', state, page],
    queryFn: () => api.get<Page<RequestRow>>(`${B}/requests`, { state, page, size: 10 }),
    placeholderData: (p) => p,
    refetchInterval: 60_000,
  });

  const columns: Column<RequestRow>[] = [
    { key: 'code', header: 'Kod', className: 'whitespace-nowrap', cell: (r) => <span className="num font-semibold text-fg">{r.code}</span> },
    {
      key: 'destination', header: 'Sorğu',
      cell: (r) => (
        <div className="min-w-0 py-1">
          <p className="truncate font-medium text-fg">{r.destination ?? 'İstiqamət göstərilməyib'}</p>
          <p className="type-caption text-muted">{r.category}</p>
        </div>
      ),
    },
    { key: 'date', header: 'Gediş', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => dates(r.dateFrom) || <span className="text-muted">Çevik</span> },
    { key: 'travelers', header: 'Nəfər', align: 'right', hideOnMobile: true, cell: (r) => <span className="num">{r.travelers}</span> },
    { key: 'budget', header: 'Büdcə', align: 'right', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => (r.budgetMax ? <span className="num font-semibold text-fg">{formatMoney(r.budgetMax, r.currency ?? 'AZN')}</span> : <span className="text-muted">Göstərilməyib</span>) },
    { key: 'created', header: 'Daxil olub', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => formatDate(r.createdAt) },
    {
      key: 'status', header: 'Status', className: 'whitespace-nowrap',
      cell: (r) => { const s = requestState(r.requestStatus, r.expiresAt, r.assignmentStatus, r.offerStatus); return <StatusPill size="sm" tone={s.tone}>{s.label}</StatusPill>; },
    },
  ];

  const data = list.data;
  return (
    <>
      <PageHeader
        title="Sorğular"
        description="Müştərilərin fərdi səyahət sorğuları. Uyğun olanlara qiymət təklifi göndərin."
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Sorğular' }]}
      />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <Select className="w-56" aria-label="Sorğu statusu" value={state} onChange={(e) => { setState(e.target.value); setPage(1); }}>
              <option value="">Bütün sorğular</option>
              <option value="open">Açıq sorğular</option>
              <option value="offered">Təklif verdiklərim</option>
              <option value="closed">Bağlanmışlar</option>
            </Select>
          </Toolbar>
          <DataTable
            caption="Sorğular"
            columns={columns}
            rows={data?.items}
            rowKey={(r) => r.id}
            loading={list.isLoading}
            error={list.isError && !data}
            onRetry={() => void list.refetch()}
            filtered={Boolean(state)}
            onRowClick={(r) => nav(`/requests/${r.id}`)}
          />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
    </>
  );
}
