import { useMutation, useQuery } from '@tanstack/react-query';
import { Button, Card, DataTable, PageHeader, Pagination, SearchInput, Select, Toolbar, formatDate, formatMoney, useDebounced, useToast, type Column, type SortState } from '@aztrip/ui';
import type { BookingRow, Page } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Download, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { saveBlob, holdLeft } from '../../lib/download';
import { bookingSources, bookingStatusLabels, bookingStatusTone, paymentStatusLabels, sourceLabel } from '../../lib/labels';
import { ManualBookingDrawer } from './ManualBooking';

const TABS = [['', 'Hamısı'], ['NEW', 'Yeni'], ['PENDING_CONFIRMATION', 'Təsdiq gözləyir'], ['CONFIRMED', 'Təsdiqlənib'], ['IN_PROGRESS', 'Davam edir'], ['COMPLETED', 'Tamamlanıb'], ['CANCELLED', 'Ləğv edilib'], ['REJECTED', 'Rədd edilib']] as const;

export function BookingsPage() {
  const { can } = useAuth();
  const nav = useNavigate();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState(params.get('status') ?? '');
  const [q, setQ] = useState('');
  const [payment, setPayment] = useState('');
  const [source, setSource] = useState('');
  const [sort, setSort] = useState<SortState>(null);
  const [page, setPage] = useState(1);
  const creating = params.get('new') === '1';
  const dq = useDebounced(q, 300);
  const size = 10;
  const filters = { q: dq, status: tab, paymentStatus: payment, source };

  const list = useQuery({
    queryKey: ['bookings', 'list', filters, sort, page],
    queryFn: () => api.get<Page<BookingRow>>(`${B}/bookings`, { ...filters, sort, page, size }),
    placeholderData: (p) => p,
    refetchInterval: 60_000,
  });

  const exportCsv = useMutation({
    mutationFn: () => api.download(`${B}/bookings/export`, filters),
    onSuccess: ({ blob, filename }) => saveBlob(blob, filename || 'bookings.csv'),
    onError: (e) => toast.show({ tone: 'danger', title: 'Yükləmək alınmadı', description: errorMessage(e) }),
  });

  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const columns: Column<BookingRow>[] = [
    {
      key: 'code', header: 'Kod', sortKey: 'code', className: 'whitespace-nowrap',
      // in the first column on purpose: the status column can be off screen on a laptop
      cell: (r) => (
        <div className="py-1">
          <span className="num font-semibold text-fg">{r.code}</span>
          {r.cancellationRequested && <p className="type-caption font-semibold text-danger">Ləğv sorğusu var</p>}
        </div>
      ),
    },
    {
      key: 'customer', header: 'Müştəri',
      cell: (r) => (
        <div className="min-w-0 py-1">
          <p className="truncate font-medium text-fg">{r.customerName}</p>
          {r.customerPhone && <p className="type-caption num truncate text-muted">{r.customerPhone}</p>}
        </div>
      ),
    },
    {
      key: 'service', header: 'Xidmət', hideOnMobile: true,
      cell: (r) => (
        <div className="min-w-0 py-1">
          <p className="truncate text-fg">{r.serviceTitle}</p>
          <p className="type-caption text-muted">{sourceLabel(r.source)}</p>
        </div>
      ),
    },
    { key: 'date', header: 'Tarix', sortKey: 'serviceDate', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => (r.serviceDate ? formatDate(r.serviceDate) : <span className="text-muted">Göstərilməyib</span>) },
    {
      key: 'total', header: 'Məbləğ', align: 'right', sortKey: 'total', className: 'whitespace-nowrap',
      cell: (r) => (
        <div className="py-1">
          <p className="font-semibold text-fg">{formatMoney(r.total, r.currency)}</p>
          {r.paid > 0 && r.paid < r.total && <p className="type-caption text-muted">Ödənilib: {formatMoney(r.paid, r.currency)}</p>}
        </div>
      ),
    },
    {
      key: 'payment', header: 'Ödəniş', hideOnMobile: true, className: 'whitespace-nowrap',
      cell: (r) => { const p = paymentStatusLabels[r.paymentStatus]; return <StatusPill size="sm" tone={p?.tone}>{p?.label ?? r.paymentStatus}</StatusPill>; },
    },
    {
      key: 'status', header: 'Status', sortKey: 'status', className: 'whitespace-nowrap',
      cell: (r) => {
        const hold = r.status === 'NEW' || r.status === 'PENDING_CONFIRMATION' ? holdLeft(r.holdExpiresAt) : null;
        return (
          <div className="py-1">
            <StatusPill size="sm" tone={bookingStatusTone[r.status]}>{bookingStatusLabels[r.status] ?? r.status}</StatusPill>
            {hold && <p className={`type-caption mt-1 ${hold.expired ? 'text-danger' : 'text-muted'}`}>Cavab müddəti: {hold.text}</p>}
          </div>
        );
      },
    },
  ];

  const data = list.data;
  return (
    <>
      <PageHeader
        title="Rezervasiyalar"
        description="Marketplace-dən gələn sorğular və əl ilə yaratdığınız rezervasiyalar."
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Rezervasiyalar' }]}
        actions={
          <>
            {can('bookings.export') && <Button variant="secondary" iconStart={<Download size={18} />} loading={exportCsv.isPending} onClick={() => exportCsv.mutate()}>CSV yüklə</Button>}
            {can('bookings.create') && <Button iconStart={<Plus size={18} />} onClick={() => setParams({ new: '1' }, { replace: true })}>Yeni rezervasiya</Button>}
          </>
        }
      />

      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <SearchInput className="w-full sm:w-80" value={q} onChange={reset(setQ)} placeholder="Kod, müştəri və ya xidmət" label="Rezervasiya axtarışı" />
            <Select className="w-48" aria-label="Rezervasiya statusu" value={tab} onChange={(e) => reset(setTab)(e.target.value)}>
              <option value="">Bütün statuslar</option>
              {TABS.filter(([v]) => v).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <Select className="w-48" aria-label="Ödəniş statusu" value={payment} onChange={(e) => reset(setPayment)(e.target.value)}>
              <option value="">Bütün ödənişlər</option>
              {Object.entries(paymentStatusLabels).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}
            </Select>
            <Select className="w-44" aria-label="Mənbə" value={source} onChange={(e) => reset(setSource)(e.target.value)}>
              <option value="">Bütün mənbələr</option>
              {bookingSources.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
          </Toolbar>
          <DataTable
            caption="Rezervasiyalar"
            columns={columns}
            rows={data?.items}
            rowKey={(r) => r.id}
            loading={list.isLoading}
            error={list.isError && !data}
            onRetry={() => void list.refetch()}
            filtered={Boolean(tab || dq || payment || source)}
            sort={sort}
            onSortChange={(s) => { setSort(s); setPage(1); }}
            onRowClick={(r) => nav(`/bookings/${r.id}`)}
          />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>

      <ManualBookingDrawer open={creating} customerId={params.get('customer')} onClose={() => setParams({}, { replace: true })} onCreated={(id) => nav(`/bookings/${id}`)} />
    </>
  );
}
