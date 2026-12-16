import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, ConfirmDialog, DataTable, PageHeader, Pagination, SearchInput, Select, Toolbar, formatDate, formatNumber, useDebounced, useToast, type Column } from '@aztrip/ui';
import type { Page } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { StatusPill } from '../../components/StatusPill';
import { ExportButton } from '../../components/ExportButton';
import { api, A } from '../../lib/api';
import type { AdminCustomerRow } from '../../lib/types';

export function CustomersPage() {
  const { can } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState<AdminCustomerRow | null>(null);
  const dq = useDebounced(q, 300);

  const list = useQuery({ queryKey: ['customers', 'list', dq, status, page], queryFn: () => api.get<Page<AdminCustomerRow>>(`${A}/customers`, { q: dq, status, page, size: 10 }), placeholderData: (p) => p });
  const change = useMutation({
    mutationFn: (c: AdminCustomerRow) => api.put(`${A}/customers/${c.id}/status`, { status: c.status === 'DISABLED' ? 'ACTIVE' : 'DISABLED' }),
    onSuccess: () => { setTarget(null); void qc.invalidateQueries({ queryKey: ['customers'] }); toast.show({ tone: 'success', title: 'Status dəyişdi' }); },
    onError: (e) => { setTarget(null); toast.show({ tone: 'danger', title: 'Əməliyyat alınmadı', description: errorMessage(e) }); },
  });
  const manage = can('platform.support.manage');

  const columns: Column<AdminCustomerRow>[] = [
    { key: 'name', header: 'Müştəri', cell: (r) => <div className="min-w-0 py-1.5"><p className="truncate font-semibold text-fg">{r.fullName}</p><p className="type-caption truncate text-muted">{r.email}</p></div> },
    { key: 'phone', header: 'Telefon', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => (r.phone ? <span className="num text-fg">{r.phone}</span> : <span className="text-muted">Göstərilməyib</span>) },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (r) => <StatusPill tone={r.status === 'ACTIVE' ? 'success' : r.status === 'DISABLED' ? 'danger' : 'warning'} size="sm">{r.status === 'ACTIVE' ? 'Aktiv' : r.status === 'DISABLED' ? 'Bloklanıb' : 'Təsdiq gözləyir'}</StatusPill> },
    { key: 'verified', header: 'E-poçt', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{r.emailVerifiedAt ? 'Təsdiqlənib' : 'Təsdiqlənməyib'}</span> },
    { key: 'bookings', header: 'Rezervasiya', align: 'right', cell: (r) => formatNumber(r.bookings) },
    { key: 'last', header: 'Son giriş', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{r.lastLoginAt ? formatDate(r.lastLoginAt) : '—'}</span> },
    { key: 'created', header: 'Qeydiyyat', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{formatDate(r.createdAt)}</span> },
    ...(manage ? [{ key: 'act', header: '', align: 'right' as const, pinned: true, className: 'whitespace-nowrap', cell: (r: AdminCustomerRow) => <Button size="sm" variant={r.status === 'DISABLED' ? 'secondary' : 'danger'} onClick={() => setTarget(r)}>{r.status === 'DISABLED' ? 'Blokdan çıxar' : 'Blokla'}</Button> }] : []),
  ];
  const data = list.data;
  const blocking = target?.status !== 'DISABLED';
  return (
    <>
      <PageHeader title="Müştərilər" description="Marketplace-də qeydiyyatdan keçən müştərilər." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Müştərilər' }]}
        actions={<ExportButton name="customers" filters={{ q: dq, status }} />} />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <SearchInput className="w-full sm:w-80" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Ad, e-poçt və ya telefon" label="Müştəri axtarışı" />
            <Select className="w-48" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Bütün statuslar</option>
              <option value="ACTIVE">Aktiv</option>
              <option value="DISABLED">Bloklanıb</option>
            </Select>
          </Toolbar>
          <DataTable caption="Müştərilər" columns={columns} rows={data?.items} rowKey={(r) => r.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(dq || status)} />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
      {target && (
        <ConfirmDialog open onClose={() => setTarget(null)} onConfirm={() => change.mutate(target)} loading={change.isPending} destructive={blocking}
          title={blocking ? 'Müştəri bloklansın?' : 'Blok götürülsün?'}
          description={blocking ? `${target.fullName} hesaba daxil ola bilməyəcək və açıq sessiyaları bağlanacaq.` : `${target.fullName} yenidən daxil ola biləcək.`}
          confirmLabel={blocking ? 'Blokla' : 'Blokdan çıxar'} />
      )}
    </>
  );
}
