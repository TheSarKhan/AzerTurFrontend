import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, ConfirmDialog, DataTable, DatePicker, EmptyState, Field, Input, PageHeader, Pagination, Select, Textarea, Toolbar, formatDate, formatMoney, useToast, type Column } from '@aztrip/ui';
import type { Page } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { FormDialog, num, useSubmit } from '../../components/FormDialog';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { promotionKindLabels, promotionStatusLabels } from '../../lib/labels';
import type { AdminCompanyRow, Promotion } from '../../lib/types';

const TZ = 'Asia/Baku';
/** The calendar day of an instant in Baku, as yyyy-mm-dd. */
const dayOf = (iso: string) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: TZ });
const startOf = (d: string) => new Date(`${d}T00:00:00+04:00`).toISOString();
const endOf = (d: string) => new Date(`${d}T23:59:59+04:00`).toISOString();
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: TZ });

const needsTour = (kind: string) => kind === 'FEATURED_TOUR' || kind === 'SPONSORED_SEARCH';

function PromotionDialog({ promo, onClose, onSaved }: { promo: Promotion | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({
    kind: promo?.kind ?? 'FEATURED_TOUR', companyId: promo?.companyId ?? '', tourId: promo?.tourId ?? '', title: promo?.title ?? '', subtitle: promo?.subtitle ?? '', linkUrl: promo?.linkUrl ?? '',
    startsAt: promo ? dayOf(promo.startsAt) : today() as string | null, endsAt: promo ? dayOf(promo.endsAt) : null as string | null,
    priority: String(promo?.priority ?? 0), status: promo?.status ?? 'DRAFT', price: promo?.price != null ? String(promo.price) : '', currency: promo?.currency ?? 'AZN', note: promo?.note ?? '',
  });
  const companies = useQuery({ queryKey: ['companies', 'options'], queryFn: () => api.get<Page<AdminCompanyRow>>(`${A}/companies`, { status: 'APPROVED', size: 100 }), staleTime: 60_000 });
  const tours = useQuery({
    queryKey: ['promotions', 'tours', f.companyId],
    queryFn: () => api.get<Page<{ id: string; title: string }>>('/api/v1/public/tours', { companyId: f.companyId, size: 50 }),
    enabled: needsTour(f.kind) && Boolean(f.companyId),
  });
  const priority = num(f.priority);
  const price = num(f.price);
  const { m, error, errors, run } = useSubmit(
    () => {
      const body = {
        kind: f.kind, companyId: f.companyId || null, tourId: needsTour(f.kind) ? f.tourId || null : null, title: f.title.trim() || null, subtitle: f.subtitle.trim() || null, imageFileId: promo?.imageFileId ?? null, linkUrl: f.linkUrl.trim() || null,
        startsAt: startOf(f.startsAt!), endsAt: endOf(f.endsAt!), priority: priority ?? 0, status: f.status, price, currency: price !== null ? f.currency : null, note: f.note.trim() || null,
      };
      return promo ? api.put(`${A}/promotions/${promo.id}`, body) : api.post(`${A}/promotions`, body);
    },
    () => { onSaved(); onClose(); },
  );
  const valid = Boolean(f.startsAt && f.endsAt && f.endsAt >= f.startsAt) && (!needsTour(f.kind) || Boolean(f.tourId)) && priority !== null && (f.kind !== 'HOME_BANNER' || Boolean(f.title.trim()));
  return (
    <FormDialog title={promo ? 'Təbliği redaktə et' : 'Yeni təbliğ'} size="lg" onClose={onClose} formId="promo-form" onSubmit={(e) => run(e, valid)} loading={m.isPending} submitLabel="Saxla" error={error}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Növ"><Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value, tourId: '' })}>{Object.entries(promotionKindLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field label="Status"><Select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>{Object.entries(promotionStatusLabels).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}</Select></Field>
      </div>
      <Field label="Şirkət" error={errors.companyId} helper={needsTour(f.kind) ? undefined : 'Boş qala bilər'}>
        <Select value={f.companyId} onChange={(e) => setF({ ...f, companyId: e.target.value, tourId: '' })}><option value="">Seçin</option>{companies.data?.items.map((c) => <option key={c.id} value={c.id}>{c.brandName}</option>)}</Select>
      </Field>
      {needsTour(f.kind) && (
        <Field label="Tur" required error={errors.tourId} helper={f.companyId && tours.isSuccess && tours.data.items.length === 0 ? 'Bu şirkətin dərc edilmiş turu yoxdur' : 'Əvvəlcə şirkət seçin'}>
          <Select value={f.tourId} disabled={!f.companyId} onChange={(e) => setF({ ...f, tourId: e.target.value })}>
            <option value="">Seçin</option>
            {promo?.tourId && !tours.data?.items.some((t) => t.id === promo.tourId) && <option value={promo.tourId}>{promo.tourTitle}</option>}
            {tours.data?.items.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </Select>
        </Field>
      )}
      <Field label="Başlıq" required={f.kind === 'HOME_BANNER'} error={errors.title}><Input value={f.title} maxLength={200} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <Field label="Alt başlıq" error={errors.subtitle}><Input value={f.subtitle} maxLength={300} onChange={(e) => setF({ ...f, subtitle: e.target.value })} /></Field>
      <Field label="Keçid" error={errors.linkUrl} helper="Məsələn, /tours/bali-turu"><Input value={f.linkUrl} maxLength={300} onChange={(e) => setF({ ...f, linkUrl: e.target.value })} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Başlayır" required><DatePicker value={f.startsAt} clearable={false} onChange={(v) => setF({ ...f, startsAt: v })} label="Başlanğıc tarix" /></Field>
        <Field label="Bitir" required error={errors.endsAt ?? (f.startsAt && f.endsAt && f.endsAt < f.startsAt ? 'Bitmə tarixi başlanğıcdan əvvəl ola bilməz' : undefined)}><DatePicker value={f.endsAt} min={f.startsAt ?? undefined} onChange={(v) => setF({ ...f, endsAt: v })} label="Son tarix" /></Field>
        <Field label="Prioritet" error={errors.priority} helper="Böyük rəqəm öndə göstərilir"><Input type="number" value={f.priority} onChange={(e) => setF({ ...f, priority: e.target.value })} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
        <Field label="Şirkətdən alınan məbləğ" error={errors.price}><Input type="number" min={0} step="0.01" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} inputMode="decimal" /></Field>
        <Field label="Valyuta"><Select value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })}><option>AZN</option><option>USD</option><option>EUR</option></Select></Field>
      </div>
      <Field label="Daxili qeyd" helper="Saytda göstərilmir"><Textarea rows={2} maxLength={1000} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
    </FormDialog>
  );
}

export function PromotionsPage() {
  const { can } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Promotion | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Promotion | null>(null);
  const manage = can('platform.premium.manage');
  const list = useQuery({ queryKey: ['promotions', kind, status, page], queryFn: () => api.get<Page<Promotion>>(`${A}/promotions`, { kind, status, page, size: 10 }), placeholderData: (p) => p });
  const refresh = () => qc.invalidateQueries({ queryKey: ['promotions'] });
  const del = useMutation({
    mutationFn: (p: Promotion) => api.delete(`${A}/promotions/${p.id}`),
    onSuccess: () => { setDeleting(null); void refresh(); toast.show({ tone: 'success', title: 'Təbliğ silindi' }); },
    onError: (e) => { setDeleting(null); toast.show({ tone: 'danger', title: 'Silmək alınmadı', description: errorMessage(e) }); },
  });

  const columns: Column<Promotion>[] = [
    { key: 'what', header: 'Təbliğ', cell: (p) => <div className="min-w-0 py-1.5"><p className="truncate font-semibold text-fg">{p.title || p.tourTitle || p.companyName || '—'}</p><p className="type-caption truncate text-muted">{promotionKindLabels[p.kind] ?? p.kind}{p.companyName ? `, ${p.companyName}` : ''}</p></div> },
    { key: 'period', header: 'Müddət', hideOnMobile: true, className: 'whitespace-nowrap', cell: (p) => <span className="text-fg-2">{formatDate(p.startsAt)} – {formatDate(p.endsAt)}</span> },
    { key: 'prio', header: 'Prioritet', align: 'right', hideOnMobile: true, cell: (p) => <span className="num text-fg-2">{p.priority}</span> },
    { key: 'price', header: 'Məbləğ', align: 'right', hideOnMobile: true, className: 'whitespace-nowrap', cell: (p) => <span className="num text-fg-2">{p.price != null && p.currency ? formatMoney(p.price, p.currency) : '—'}</span> },
    { key: 'status', header: 'Status', className: 'whitespace-nowrap', cell: (p) => { const s = promotionStatusLabels[p.status]; return <div className="flex flex-col items-start gap-1"><StatusPill tone={s?.tone ?? 'neutral'} size="sm">{s?.label ?? p.status}</StatusPill>{p.live && <span className="type-caption font-semibold text-success">İndi saytda göstərilir</span>}</div>; } },
    ...(manage ? [{ key: 'act', header: '', align: 'right' as const, className: 'whitespace-nowrap', cell: (p: Promotion) => (
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="secondary" iconStart={<Pencil size={14} />} onClick={() => setEditing(p)}>Redaktə</Button>
        <Button size="sm" variant="danger" iconStart={<Trash2 size={14} />} onClick={() => setDeleting(p)}>Sil</Button>
      </div>
    ) }] : []),
  ];
  const data = list.data;
  return (
    <>
      <PageHeader title="Təbliğ" description="Önə çıxarılan turlar, axtarışda sponsorlu nəticələr və ana səhifə bannerləri."
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Təbliğ' }]}
        actions={manage ? <Button iconStart={<Plus size={18} />} onClick={() => setEditing('new')}>Yeni təbliğ</Button> : undefined} />
      <Card padded={false} className="overflow-hidden">
        <div className="p-4 md:p-6">
          <Toolbar>
            <Select className="w-56" aria-label="Növ" value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }}><option value="">Bütün növlər</option>{Object.entries(promotionKindLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
            <Select className="w-48" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">Bütün statuslar</option>{Object.entries(promotionStatusLabels).map(([v, l]) => <option key={v} value={v}>{l.label}</option>)}</Select>
          </Toolbar>
          {data && data.totalElements === 0 && !kind && !status ? <EmptyState compact kind="empty" title="Təbliğ yoxdur" description="Hələ heç bir təbliğ əlavə edilməyib." /> : (
            <DataTable caption="Təbliğlər" columns={columns} rows={data?.items} rowKey={(p) => p.id} loading={list.isLoading} error={list.isError && !data} onRetry={() => void list.refetch()} filtered={Boolean(kind || status)} />
          )}
          {data && data.totalElements > 0 && <Pagination page={data.page} totalPages={data.totalPages} total={data.totalElements} size={data.size} onPageChange={setPage} />}
        </div>
      </Card>
      {editing && <PromotionDialog promo={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { void refresh(); toast.show({ tone: 'success', title: 'Təbliğ saxlanıldı' }); }} />}
      {deleting && <ConfirmDialog open onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting)} loading={del.isPending} destructive title="Təbliğ silinsin?" description="Təbliğ saytdan dərhal çıxarılır." confirmLabel="Sil" />}
    </>
  );
}
