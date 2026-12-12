import { useMutation, useQuery } from '@tanstack/react-query';
import { Button, Card, DataTable, PageHeader, Pagination, SearchInput, Select, Toolbar, formatDate, formatNumber, useDebounced, useToast, type Column, type SortState } from '@aztrip/ui';
import type { CustomerRow, Page } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Download, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { saveBlob } from '../../lib/download';
import { customerSources } from '../../lib/labels';
import { CustomerDialog } from './CustomerDialog';

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toLocaleUpperCase('az')).join('');

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  return <span className="flex shrink-0 items-center justify-center rounded-full bg-[#FFEDD5] text-sm font-bold text-[#C2410C]" style={{ width: size, height: size }} aria-hidden="true">{initials(name)}</span>;
}

export function CustomersPage() {
  const { can } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [source, setSource] = useState('');
  const [sort, setSort] = useState<SortState>(null);
  const [page, setPage] = useState(1);
  const [params, setParams] = useSearchParams();
  const creating = params.get('new') === '1';
  const setCreating = (v: boolean) => setParams(v ? { new: '1' } : {}, { replace: true });
  const dq = useDebounced(q, 300);
  const size = 10;

  const list = useQuery({
    queryKey: ['customers', 'list', dq, source, sort, page],
    queryFn: () => api.get<Page<CustomerRow>>(`${B}/customers`, { q: dq, source, sort, page, size }),
    placeholderData: (p) => p,
  });
  const exportCsv = useMutation({
    mutationFn: () => api.download(`${B}/customers/export`),
    onSuccess: ({ blob, filename }) => saveBlob(blob, filename || 'customers.csv'),
    onError: (e) => toast.show({ tone: 'danger', title: 'Yükləmək alınmadı', description: errorMessage(e) }),
  });

  const columns: Column<CustomerRow>[] = [
    {
      key: 'name', header: 'Müştəri', sortKey: 'name',
      cell: (r) => (
        <div className="flex min-w-0 items-center gap-3 py-1.5">
          <Avatar name={r.fullName} />
          <div className="min-w-0"><p className="truncate font-semibold text-fg">{r.fullName}</p>{r.email && <p className="type-caption truncate text-muted">{r.email}</p>}</div>
        </div>
      ),
    },
    ...(can('customers.contact') ? [{ key: 'phone', header: 'Telefon', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r: CustomerRow) => (r.phone ? <span className="num text-fg">{r.phone}</span> : <span className="text-muted">Göstərilməyib</span>) }] : []),
    { key: 'source', header: 'Mənbə', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{customerSources.find(([v]) => v === r.source)?.[1] ?? r.source}</span> },
    { key: 'bookings', header: 'Rezervasiya', align: 'right', sortKey: 'bookings', cell: (r) => formatNumber(r.bookings) },
    { key: 'assignee', header: 'Məsul əməkdaş', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => (r.assignedName ? <span className="text-fg-2">{r.assignedName}</span> : <span className="text-muted">Təyin edilməyib</span>) },
    { key: 'created', header: 'Əlavə edilib', sortKey: 'createdAt', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{formatDate(r.createdAt)}</span> },
  ];

  const data = list.data;
  return (
    <>
      <PageHeader
        title="Müştərilər"
        description="Müştəri bazanız, rezervasiyaları və ödənişləri."
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Müştərilər' }]}
        actions={
          <>
            {can('customers.export') && <Button variant="secondary" iconStart={<Download size={18} />} loading={exportCsv.isPending} onClick={() => exportCsv.mutate()}>CSV yüklə</Button>}
            {can('customers.create') && <Button iconStart={<Plus size={18} />} onClick={() => setCreating(true)}>Yeni müştəri</Button>}
          </>
        }
      />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <SearchInput className="w-full sm:w-80" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Ad, telefon və ya e-poçt" label="Müştəri axtarışı" />
            <Select className="w-48" aria-label="Mənbə" value={source} onChange={(e) => { setSource(e.target.value); setPage(1); }}>
              <option value="">Bütün mənbələr</option>
              {customerSources.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Toolbar>
          <DataTable
            caption="Müştərilər"
            columns={columns}
            rows={data?.items}
            rowKey={(r) => r.id}
            loading={list.isLoading}
            error={list.isError && !data}
            onRetry={() => void list.refetch()}
            filtered={Boolean(dq || source)}
            sort={sort}
            onSortChange={(s) => { setSort(s); setPage(1); }}
            onRowClick={(r) => nav(`/customers/${r.id}`)}
          />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
      {creating && <CustomerDialog onClose={() => setCreating(false)} onSaved={(c) => nav(`/customers/${c.id}`)} />}
    </>
  );
}
