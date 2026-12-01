import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, ConfirmDialog, DataTable, Dialog, Donut, Field, FormStack, IconButton, Input, Menu, PageHeader, Pagination, SearchInput, Select, StatCard, StatusText, Toolbar, categorical, formatDate, formatMoney, formatNumber, statusColors, useDebounced, useToast, type Column, type MenuItem, type SortState } from '@aztrip/ui';
import type { Page, TourEditor, TourRow, TourStats, TourStatus } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Archive, ArchiveRestore, Copy, Eye, FileClock, ImageIcon, MoreHorizontal, Pause, Pencil, Play, Plus, Armchair, Undo2, Layers } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { fieldErrors } from '../../lib/form';
import { tourStatus } from '../../lib/labels';
import { fileUrl, useCategories, useCurrencies } from '../../lib/reference';

const TABS: { value: string; label: string; statuses: TourStatus[] }[] = [
  { value: '', label: 'Hamısı', statuses: [] },
  { value: 'DRAFT', label: 'Qaralama', statuses: ['DRAFT'] },
  { value: 'PENDING_REVIEW', label: 'Yoxlamada', statuses: ['PENDING_REVIEW'] },
  { value: 'REVISION_REQUIRED', label: 'Düzəliş tələb olunur', statuses: ['REVISION_REQUIRED'] },
  { value: 'PUBLISHED', label: 'Yayımda', statuses: ['PUBLISHED'] },
  { value: 'PAUSED', label: 'Dayandırılıb', statuses: ['PAUSED'] },
  { value: 'SOLD_OUT', label: 'Yerlər tükənib', statuses: ['SOLD_OUT'] },
  { value: 'ARCHIVED', label: 'Arxiv', statuses: ['ARCHIVED'] },
];

function NewServiceDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate();
  const cats = useCategories();
  const currencies = useCurrencies();
  const [f, setF] = useState({ title: '', categoryId: '', currency: 'AZN', priceMode: 'PER_PERSON' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const create = useMutation({
    mutationFn: () => api.post<TourEditor>(`${B}/tours`, { title: f.title.trim(), categoryId: f.categoryId, currency: f.currency, priceMode: f.priceMode }),
    onSuccess: (t) => nav(`/services/${t.id}`),
    onError: (e) => { setErrors(fieldErrors(e)); setError(errorMessage(e)); },
  });
  const catalog = cats.data?.filter((c) => c.mode === 'CATALOG') ?? [];
  function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!f.title.trim()) local.title = 'Ad tələb olunur';
    if (!f.categoryId) local.categoryId = 'Kateqoriya seçin';
    setErrors(local);
    if (Object.keys(local).length === 0) create.mutate();
  }
  return (
    <Dialog open={open} onClose={onClose} title="Yeni xidmət" description="Əsas məlumatı daxil edin, qalan bölmələri növbəti səhifədə doldurarsınız. Qaralama avtomatik saxlanılır."
      footer={<><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button type="submit" form="new-service" loading={create.isPending}>Yarat və davam et</Button></>}>
      <form id="new-service" onSubmit={submit} noValidate>
        <FormStack>
          {error && !Object.keys(errors).length && <Alert tone="danger">{error}</Alert>}
          <Field label="Ad" error={errors.title} required><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Məsələn, Qəbələdə təbiət və dağ mənzərələri" autoFocus /></Field>
          <Field label="Kateqoriya" error={errors.categoryId} required>
            <Select value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}><option value="">Seçin</option>{catalog.map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}</Select>
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Valyuta"><Select value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })}>{(currencies.data ?? [{ code: 'AZN', name: 'AZN', symbol: '₼' }]).map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}</Select></Field>
            <Field label="Qiymət növü"><Select value={f.priceMode} onChange={(e) => setF({ ...f, priceMode: e.target.value })}><option value="PER_PERSON">Nəfər başına</option><option value="PER_PACKAGE">Paket</option></Select></Field>
          </div>
        </FormStack>
      </form>
    </Dialog>
  );
}

export function ServicesPage() {
  const { me, can } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const [tab, setTab] = useState('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortState>(null);
  const [page, setPage] = useState(1);
  const [params, setParams] = useSearchParams();
  const creating = params.get('new') === '1';
  const setCreating = (v: boolean) => setParams(v ? { new: '1' } : {}, { replace: true });
  const [confirm, setConfirm] = useState<{ row: TourRow; action: 'archive' | 'pause' } | null>(null);
  const dq = useDebounced(q, 300);
  const size = 10;

  const stats = useQuery({ queryKey: ['tours', 'stats'], queryFn: () => api.get<TourStats>(`${B}/tours/stats`) });
  const list = useQuery({
    queryKey: ['tours', 'list', tab, dq, sort, page],
    queryFn: () => api.get<Page<TourRow>>(`${B}/tours`, { status: tab, q: dq, sort, page, size }),
    placeholderData: (p) => p,
  });

  const act = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) => api.post<TourEditor>(`${B}/tours/${id}/${action}`),
    onSuccess: (_d, v) => {
      void qc.invalidateQueries({ queryKey: ['tours'] });
      toast.show({ tone: 'success', title: { duplicate: 'Dublikat yaradıldı', pause: 'Xidmət dayandırıldı', resume: 'Xidmət davam etdirildi', archive: 'Xidmət arxivləndi', unarchive: 'Xidmət arxivdən çıxarıldı', withdraw: 'Yoxlama geri çəkildi' }[v.action] ?? 'Hazırdır' });
      if (v.action === 'duplicate') nav(`/services/${_d.id}`);
    },
    onError: (e) => toast.show({ tone: 'danger', title: errorMessage(e) }),
  });

  const counts = stats.data?.byStatus ?? {};
  const countFor = (statuses: TourStatus[]) => (statuses.length === 0 ? stats.data?.total : statuses.reduce((a, s) => a + (counts[s] ?? 0), 0));
  const approved = me?.company?.status === 'APPROVED';
  const canEdit = can('services.update');

  const donut = (Object.keys(tourStatus) as TourStatus[]).filter((s) => (counts[s] ?? 0) > 0).map((s, i) => ({
    label: tourStatus[s]!.label,
    value: counts[s] ?? 0,
    color: ({ PUBLISHED: statusColors.success, PENDING_REVIEW: statusColors.warning, REVISION_REQUIRED: categorical[0], DRAFT: statusColors.neutral, SOLD_OUT: categorical[1], PAUSED: categorical[3], REJECTED: statusColors.danger, ARCHIVED: '#9CA3AF', EXPIRED: categorical[5] } as Record<string, string>)[s] ?? categorical[i % 6]!,
  }));

  const rowMenu = (r: TourRow): MenuItem[] => {
    const live = r.status === 'PUBLISHED' || r.status === 'SOLD_OUT';
    const items: MenuItem[] = [{ label: 'Redaktə et', icon: <Pencil size={16} />, onSelect: () => nav(`/services/${r.id}`) }];
    if (can('services.create')) items.push({ label: 'Dublikat et', icon: <Copy size={16} />, onSelect: () => act.mutate({ id: r.id, action: 'duplicate' }) });
    if (can('services.submit')) {
      if (r.status === 'PENDING_REVIEW') items.push({ label: 'Yoxlamanı geri çək', icon: <Undo2 size={16} />, onSelect: () => act.mutate({ id: r.id, action: 'withdraw' }) });
      if (live) items.push({ label: 'Dayandır', icon: <Pause size={16} />, onSelect: () => setConfirm({ row: r, action: 'pause' }) });
      if (r.status === 'PAUSED') items.push({ label: 'Davam et', icon: <Play size={16} />, disabled: !approved, reason: 'Şirkət təsdiqlənməyib', onSelect: () => act.mutate({ id: r.id, action: 'resume' }) });
    }
    if (can('services.delete')) {
      if (r.status === 'ARCHIVED') items.push({ label: 'Arxivdən çıxar', icon: <ArchiveRestore size={16} />, onSelect: () => act.mutate({ id: r.id, action: 'unarchive' }), separatorBefore: true });
      else items.push({ label: 'Arxivlə', icon: <Archive size={16} />, destructive: true, separatorBefore: true, onSelect: () => setConfirm({ row: r, action: 'archive' }) });
    }
    return items;
  };

  const columns: Column<TourRow>[] = [
    {
      key: 'title', header: 'Xidmət', sortKey: 'title',
      cell: (r) => (
        <div className="flex min-w-0 items-center gap-3 py-2">
          <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-item bg-page-alt text-line-input">
            {r.coverFileId ? <img src={fileUrl(r.coverFileId)!} alt="" loading="lazy" className="size-full object-cover" /> : <ImageIcon size={20} aria-hidden="true" />}
          </div>
          <div className="min-w-0">
            <p className="truncate font-semibold text-fg">{r.title}</p>
            <p className="type-caption truncate text-muted">{r.destination ?? 'Məkan göstərilməyib'}</p>
          </div>
        </div>
      ),
    },
    { key: 'category', header: 'Kateqoriya', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => <span className="text-fg-2">{r.category}</span> },
    { key: 'price', header: 'Qiymət', align: 'right', sortKey: 'price', className: 'whitespace-nowrap', cell: (r) => (r.minPrice === null ? <span className="text-muted">Yoxdur</span> : <span className="font-semibold">{formatMoney(r.minPrice, r.currency)}</span>) },
    { key: 'seats', header: 'Boş yer', align: 'right', hideOnMobile: true, cell: (r) => formatNumber(r.seatsAvailable) },
    { key: 'departure', header: 'Ən yaxın tarix', sortKey: 'departure', hideOnMobile: true, className: 'whitespace-nowrap', cell: (r) => (r.nextDeparture ? formatDate(r.nextDeparture) : <span className="text-muted">Tarix yoxdur</span>) },
    { key: 'bookings', header: 'Rezervasiya', align: 'right', hideOnMobile: true, cell: (r) => formatNumber(r.bookings) },
    { key: 'status', header: 'Status', sortKey: 'status', className: 'whitespace-nowrap', cell: (r) => <StatusText tone={tourStatus[r.status]?.tone}>{tourStatus[r.status]?.label ?? r.status}</StatusText> },
    { key: 'menu', header: <span className="sr-only">Əməliyyatlar</span>, align: 'right', width: '56px', cell: (r) => <Menu label={`${r.title}: əməliyyatlar`} items={rowMenu(r)} trigger={<IconButton label="Əməliyyatlar"><MoreHorizontal size={20} /></IconButton>} /> },
  ];

  const data = list.data;
  return (
    <>
      <PageHeader title="Xidmətlər" description="Marketplace-də satdığınız turlar və ekskursiyalar." breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Xidmətlər' }]} actions={can('services.create') && <Button iconStart={<Plus size={18} />} onClick={() => setCreating(true)}>Yeni xidmət</Button>} />

      {!approved && (
        <Alert className="mb-6" tone="info" title="Şirkət təsdiqlənməyib">Elan yaradıb qaralama kimi saxlaya bilərsiniz. Yayımlamaq üçün şirkət qeydiyyatı təsdiqlənməlidir.</Alert>
      )}

      <div className="mb-6 grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard className="animate-slide-up" tone="orange" icon={<Layers />} label="Cəmi xidmət" loading={!stats.data} value={stats.data?.total ?? null} format={formatNumber} caption="bütün statuslar üzrə" />
          <StatCard className="animate-slide-up [animation-delay:60ms]" tone="teal" icon={<Eye />} label="Yayımda" loading={!stats.data} value={counts.PUBLISHED ?? 0} format={formatNumber} caption="axtarışda görünür" />
          <StatCard className="animate-slide-up [animation-delay:120ms]" tone="violet" icon={<FileClock />} label="Yoxlama gözləyir" loading={!stats.data} value={(counts.PENDING_REVIEW ?? 0) + (counts.REVISION_REQUIRED ?? 0)} format={formatNumber} caption={`${counts.REVISION_REQUIRED ?? 0} düzəliş gözləyir`} />
          <StatCard className="animate-slide-up [animation-delay:180ms]" tone="blue" icon={<Armchair />} label="Boş yerlər" loading={!stats.data} value={stats.data?.openSeats ?? null} format={formatNumber} caption="yayımdakı turlar üzrə cəm" />
        </div>
        <Card className="flex flex-col animate-slide-up [animation-delay:120ms]">
          <div className="mb-4">
            <h2 className="type-p-card text-fg">Statuslar</h2>
            <p className="type-p-body text-fg-2">Xidmətlərin paylanması</p>
          </div>
          <div className="flex flex-1 items-center">
            {donut.length === 0 ? <p className="type-p-body text-fg-2">Hələlik xidmət yoxdur.</p> : <Donut label="Xidmətlərin statusları" slices={donut} centerLabel="xidmət" size={132} />}
          </div>
        </Card>
      </div>

      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <SearchInput className="w-full sm:w-80" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Ad üzrə axtarış" label="Xidmət axtarışı" />
            <Select className="w-56" aria-label="Status" value={tab} onChange={(e) => { setTab(e.target.value); setPage(1); }}>
              {TABS.map((t) => <option key={t.value} value={t.value}>{t.value ? t.label : 'Bütün statuslar'}{countFor(t.statuses) !== undefined ? ` (${countFor(t.statuses)})` : ''}</option>)}
            </Select>
            <Select className="w-52" aria-label="Sıralama" value={sort ?? ''} onChange={(e) => { setSort(e.target.value || null); setPage(1); }}>
              <option value="">Yenilənmə: yeni əvvəl</option>
              <option value="price,asc">Qiymət: ucuzdan bahaya</option>
              <option value="price,desc">Qiymət: bahadan ucuza</option>
              <option value="departure,asc">Ən yaxın tarix</option>
              <option value="title,asc">Ad: A-Z</option>
            </Select>
          </Toolbar>
          <DataTable
            caption="Xidmətlər"
            columns={columns}
            rows={data?.items}
            rowKey={(r) => r.id}
            loading={list.isLoading}
            error={list.isError && !data}
            onRetry={() => void list.refetch()}
            filtered={Boolean(tab || dq)}
            sort={sort}
            onSortChange={(s) => { setSort(s); setPage(1); }}
            onRowClick={canEdit || can('services.view') ? (r) => nav(`/services/${r.id}`) : undefined}
            emptyState={undefined}
          />
          {data && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>

      <NewServiceDialog open={creating} onClose={() => setCreating(false)} />
      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        destructive={confirm?.action === 'archive'}
        title={confirm?.action === 'archive' ? 'Xidməti arxivlə' : 'Xidməti dayandır'}
        description={confirm?.action === 'archive' ? `"${confirm.row.title}" axtarışdan çıxarılacaq. Aktiv rezervasiyası olan xidmət arxivlənmir.` : `"${confirm?.row.title}" axtarışdan müvəqqəti çıxarılacaq. İstədiyiniz vaxt davam etdirə bilərsiniz.`}
        confirmLabel={confirm?.action === 'archive' ? 'Arxivlə' : 'Dayandır'}
        loading={act.isPending}
        onConfirm={() => confirm && act.mutate({ id: confirm.row.id, action: confirm.action }, { onSettled: () => setConfirm(null) })}
      />
    </>
  );
}
