import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, DataTable, PageHeader, Pagination, SearchInput, Select, Toolbar, formatDate, formatNumber, useDebounced, type Column, type SortState } from '@aztrip/ui';
import type { Page } from '@aztrip/api';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { CreateCompanyDialog } from './CreateCompanyDialog';
import { StatusPill } from '../../components/StatusPill';
import { ExportButton } from '../../components/ExportButton';
import { api, A } from '../../lib/api';
import { companyStatusLabels, companyStatusTones } from '../../lib/labels';
import type { AdminCompanyRow } from '../../lib/types';

export function CompaniesPage() {
  const nav = useNavigate();
  const { can } = useAuth();
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortState>(null);
  const [page, setPage] = useState(1);
  const dq = useDebounced(q, 300);

  const list = useQuery({
    queryKey: ['companies', 'list', dq, status, sort, page],
    queryFn: () => api.get<Page<AdminCompanyRow>>(`${A}/companies`, { q: dq, status, sort, page, size: 10 }),
    placeholderData: (p) => p,
  });

  const columns: Column<AdminCompanyRow>[] = [
    {
      key: 'name', header: 'Şirkət', sortKey: 'name',
      cell: (r) => (
        <div className="min-w-0 py-1.5">
          <p className="truncate font-semibold text-fg">{r.brandName}</p>
          <p className="type-caption truncate text-muted">{r.legalName}</p>
        </div>
      ),
    },
    { key: 'voen', header: 'VÖEN', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => (r.voen ? <span className="num text-fg">{r.voen}</span> : <span className="text-muted">Daxil edilməyib</span>) },
    { key: 'owner', header: 'Sahibi', hideOnMobile: true, cell: (r) => <span className="text-fg-2">{r.ownerEmail ?? '—'}</span> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => <StatusPill tone={companyStatusTones[r.status] ?? 'neutral'} size="sm">{companyStatusLabels[r.status] ?? r.status}</StatusPill> },
    { key: 'tours', header: 'Tur', align: 'right', cell: (r) => formatNumber(r.tours) },
    { key: 'submitted', header: 'Göndərilib', sortKey: 'submittedAt', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{r.submittedAt ? formatDate(r.submittedAt) : '—'}</span> },
    { key: 'created', header: 'Qeydiyyat', sortKey: 'createdAt', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{formatDate(r.createdAt)}</span> },
  ];

  const data = list.data;
  return (
    <>
      <PageHeader title="Şirkətlər" description="Qeydiyyatdan keçən şirkətlər və onların yoxlanması." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Şirkətlər' }]}
        actions={<><ExportButton name="companies" filters={{ q: dq, status }} />{can('platform.companies.review') && <Button iconStart={<Plus size={16} />} onClick={() => setCreating(true)}>Şirkət əlavə et</Button>}</>} />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <SearchInput className="w-full sm:w-80" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Ad, VÖEN və ya e-poçt" label="Şirkət axtarışı" />
            <Select className="w-56" aria-label="Status" value={status} onChange={(e) => { setParams(e.target.value ? { status: e.target.value } : {}, { replace: true }); setPage(1); }}>
              <option value="">Bütün statuslar</option>
              {Object.entries(companyStatusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Toolbar>
          <DataTable
            caption="Şirkətlər"
            columns={columns}
            rows={data?.items}
            rowKey={(r) => r.id}
            loading={list.isLoading}
            error={list.isError && !data}
            onRetry={() => void list.refetch()}
            filtered={Boolean(dq || status)}
            sort={sort}
            onSortChange={(s) => { setSort(s); setPage(1); }}
            onRowClick={(r) => nav(`/companies/${r.id}`)}
          />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
      {creating && <CreateCompanyDialog onClose={() => setCreating(false)} onDone={(id) => { setCreating(false); void qc.invalidateQueries({ queryKey: ['companies'] }); nav(`/companies/${id}`); }} />}
    </>
  );
}
