import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, ConfirmDialog, DatePicker, EmptyState, Field, FormStack, Input, Select, Skeleton, Textarea, formatDate, formatMoney, toIsoDate, useToast } from '@aztrip/ui';
import { errorMessage, isApiError } from '@aztrip/api';
import { ArrowLeft, ClipboardList, Mail, Phone, Send } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { fieldErrors } from '../../lib/form';
import { mealPlans } from '../../lib/labels';
import { dates, isOpen, requestState, type Offer, type RequestView } from './shared';

function Section({ icon, title, hint, children }: { icon: ReactNode; title: string; hint?: string; children: ReactNode }) {
  return (
    <Card>
      <div className="mb-4 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C] [&>svg]:size-5" aria-hidden="true">{icon}</span>
        <div className="min-w-0"><h2 className="type-p-card text-fg">{title}</h2>{hint && <p className="type-p-body text-fg-2">{hint}</p>}</div>
      </div>
      {children}
    </Card>
  );
}

function Info({ label, value }: { label: string; value: ReactNode }) {
  if (!value) return null;
  return <div className="min-w-0"><dt className="type-caption text-muted">{label}</dt><dd className="break-words font-medium text-fg">{value}</dd></div>;
}

function Detail({ v, reload }: { v: RequestView; reload: () => void }) {
  const { can } = useAuth();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<'decline' | 'withdraw' | null>(null);
  const r = v.request;
  const offer = v.myOffer && v.myOffer.status !== 'WITHDRAWN' ? v.myOffer : null;
  const state = requestState(r.status, r.expiresAt, v.assignmentStatus, offer?.status ?? null);
  const open = isOpen(r.status, r.expiresAt) && !['DECLINED', 'CLOSED'].includes(v.assignmentStatus);
  const canOffer = can('requests.offer') && open && (!offer || offer.status === 'SUBMITTED');

  const act = useMutation({
    mutationFn: (what: 'decline' | 'withdraw') => (what === 'decline' ? api.post(`${B}/requests/${r.id}/decline`) : api.delete(`${B}/requests/${r.id}/offer`)),
    onSuccess: (_data, what) => { setConfirm(null); toast.show({ tone: 'success', title: what === 'decline' ? 'Sorğudan imtina edildi' : 'Təklif geri çəkildi' }); reload(); },
    onError: (e) => { setConfirm(null); toast.show({ tone: 'danger', title: errorMessage(e) }); },
  });

  const budget = r.budgetMax ? `${r.budgetMin ? `${formatMoney(r.budgetMin, r.currency ?? 'AZN')} – ` : ''}${formatMoney(r.budgetMax, r.currency ?? 'AZN')}` : '';
  const party = [r.adults && `${r.adults} böyük`, r.children && `${r.children} uşaq`, r.infants && `${r.infants} körpə`].filter(Boolean).join(', ');

  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <header className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <Link to="/requests" aria-label="Sorğulara qayıt" className="flex size-11 shrink-0 items-center justify-center rounded-control border border-line-input bg-white text-fg-2 hover:bg-page-alt"><ArrowLeft size={18} /></Link>
        <div className="min-w-0 flex-1 basis-72">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="type-p-title num text-fg">{r.code}</h1>
            <StatusPill tone={state.tone}>{state.label}</StatusPill>
          </div>
          <p className="type-p-body mt-0.5 text-fg-2">{r.destination ? `${r.destination}, ${r.category}` : r.category}. Daxil olub: {formatDate(r.createdAt)}.</p>
        </div>
        {can('requests.offer') && open && !offer && <Button variant="secondary" className="text-danger" onClick={() => setConfirm('decline')}>İmtina et</Button>}
      </header>

      {v.assignmentStatus === 'DECLINED' && <div className="mb-6"><Alert tone="info" title="Bu sorğudan imtina etmisiniz">Ona təklif göndərmək mümkün deyil.</Alert></div>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Section icon={<ClipboardList />} title="Müştərinin istəyi" hint={open ? `Təklif vermək üçün son tarix: ${formatDate(r.expiresAt)}` : undefined}>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Info label="İstiqamət" value={r.destination} />
              <Info label="Çıxış məntəqəsi" value={r.origin} />
              <Info label="Tarixlər" value={dates(r.dateFrom, r.dateTo) || 'Çevik'} />
              <Info label="Çeviklik" value={r.flexibleDays > 0 ? `${r.flexibleDays} günədək` : ''} />
              <Info label="Səyahətçilər" value={party} />
              <Info label="Büdcə" value={budget} />
              <Info label="Otel" value={r.hotelStarsMin ? `${r.hotelStarsMin} ulduz və yuxarı` : ''} />
              <Info label="Qidalanma" value={mealPlans.find(([k]) => k === r.mealPlan)?.[1] ?? r.mealPlan} />
            </dl>
            {(r.notes || r.extras) && <p className="type-p-body mt-4 whitespace-pre-line break-words border-t border-line pt-4 text-fg-2">{[r.extras, r.notes].filter(Boolean).join('\n')}</p>}
          </Section>
        </div>

        <aside className="flex min-w-0 flex-col gap-6">
          {v.contactShared && (
            <Section icon={<Phone />} title="Müştəri ilə əlaqə" hint="Müştəri təklifinizi seçib.">
              <p className="type-p-card text-fg">{v.contactName}</p>
              <ul className="mt-2 flex flex-col gap-2 text-sm">
                {v.contactPhone && <li><a href={`tel:${v.contactPhone}`} className="num inline-flex items-center gap-2 text-fg hover:text-primary"><Phone size={15} className="text-muted" aria-hidden="true" />{v.contactPhone}</a></li>}
                {v.contactEmail && <li><a href={`mailto:${v.contactEmail}`} className="inline-flex items-center gap-2 break-all text-fg hover:text-primary"><Mail size={15} className="shrink-0 text-muted" aria-hidden="true" />{v.contactEmail}</a></li>}
              </ul>
              <Link to="/bookings" className="type-p-body mt-4 inline-block font-semibold text-primary hover:underline">Rezervasiyalara keç</Link>
            </Section>
          )}

          <Section icon={<Send />} title="Sizin təklifiniz" hint={offer ? undefined : canOffer ? 'Müştəri təklifinizi digərləri ilə müqayisə edəcək.' : 'Təklif göndərilməyib.'}>
            {offer && !editing && (
              <>
                <p className="type-p-card text-fg">{offer.title}</p>
                <p className="num mt-1 text-2xl font-bold text-fg">{formatMoney(offer.price, offer.currency)}</p>
                <dl className="mt-4 grid gap-3">
                  <Info label="Otel" value={offer.hotelName} />
                  <Info label="Gecə sayı" value={offer.nights} />
                  <Info label="Qiymətə daxildir" value={offer.inclusions} />
                  <Info label="Qeyd" value={offer.description} />
                  <Info label="Etibarlıdır" value={offer.validUntil ? formatDate(offer.validUntil) : ''} />
                </dl>
                {canOffer && <div className="mt-5 flex flex-wrap gap-3"><Button variant="secondary" onClick={() => setEditing(true)}>Redaktə et</Button><Button variant="tertiary" className="text-danger" onClick={() => setConfirm('withdraw')}>Geri çək</Button></div>}
              </>
            )}
            {canOffer && (!offer || editing) && <OfferForm requestId={r.id} offer={offer} currency={r.currency} onCancel={editing ? () => setEditing(false) : undefined} onSaved={() => { setEditing(false); reload(); }} />}
          </Section>
        </aside>
      </div>

      <ConfirmDialog open={confirm !== null} onClose={() => setConfirm(null)} onConfirm={() => confirm && act.mutate(confirm)} loading={act.isPending} destructive
        title={confirm === 'withdraw' ? 'Təklif geri çəkilsin?' : 'Sorğudan imtina edilsin?'}
        description={confirm === 'withdraw' ? 'Müştəri təklifinizi artıq görməyəcək.' : 'Sonra bu sorğuya təklif göndərə bilməyəcəksiniz.'}
        confirmLabel={confirm === 'withdraw' ? 'Geri çək' : 'İmtina et'} cancelLabel="Geri" />
    </div>
  );
}

function OfferForm({ requestId, offer, currency, onCancel, onSaved }: { requestId: string; offer: Offer | null; currency: string | null; onCancel?: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({
    title: offer?.title ?? '', price: offer ? String(offer.price) : '', currency: offer?.currency ?? currency ?? 'AZN', hotelName: offer?.hotelName ?? '',
    nights: offer?.nights != null ? String(offer.nights) : '', inclusions: offer?.inclusions ?? '', description: offer?.description ?? '', validUntil: offer?.validUntil ?? null,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: () => api.put(`${B}/requests/${requestId}/offer`, {
      title: f.title.trim(), price: Number(f.price), currency: f.currency, hotelName: f.hotelName.trim() || null, nights: f.nights ? Number(f.nights) : null,
      inclusions: f.inclusions.trim() || null, description: f.description.trim() || null, validUntil: f.validUntil,
    }),
    onSuccess: () => { toast.show({ tone: 'success', title: offer ? 'Təklif yeniləndi' : 'Təklif göndərildi' }); onSaved(); },
    onError: (e) => { setErrors(fieldErrors(e)); setError(errorMessage(e)); },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const local: Record<string, string> = {};
    if (!f.title.trim()) local.title = 'Başlıq tələb olunur';
    if (!(Number(f.price) > 0)) local.price = 'Qiyməti yazın';
    else if (Number(f.price) > 1_000_000) local.price = 'Qiymət 1 000 000-dan çox ola bilməz';
    if (f.nights && !(Number.isInteger(Number(f.nights)) && Number(f.nights) >= 0 && Number(f.nights) <= 90)) local.nights = '0 ilə 90 arasında tam ədəd';
    setErrors(local);
    if (Object.keys(local).length === 0) save.mutate();
  }
  const set = (k: 'title' | 'price' | 'currency' | 'hotelName' | 'nights' | 'inclusions' | 'description') => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  return (
    <form onSubmit={submit} noValidate>
      <FormStack>
        {error && <Alert tone="danger">{error}</Alert>}
        <Field label="Başlıq" error={errors.title} required><Input value={f.title} maxLength={200} onChange={set('title')} placeholder="Məsələn, İstanbul, 4 gecə" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Ümumi qiymət" error={errors.price} required><Input type="number" min={0} max={1000000} step="0.01" value={f.price} onChange={set('price')} /></Field>
          <Field label="Valyuta" error={errors.currency}><Select value={f.currency} onChange={set('currency')}><option value="AZN">AZN</option><option value="USD">USD</option><option value="EUR">EUR</option></Select></Field>
          <Field label="Otel" error={errors.hotelName}><Input value={f.hotelName} maxLength={160} onChange={set('hotelName')} /></Field>
          <Field label="Gecə sayı" error={errors.nights}><Input type="number" min={0} max={90} value={f.nights} onChange={set('nights')} /></Field>
        </div>
        <Field label="Qiymətə daxildir" error={errors.inclusions}><Textarea rows={2} maxLength={4000} value={f.inclusions} onChange={set('inclusions')} /></Field>
        <Field label="Müştəriyə qeyd" error={errors.description}><Textarea rows={3} maxLength={5000} value={f.description} onChange={set('description')} /></Field>
        <Field label="Təklif etibarlıdır (tarixədək)" error={errors.validUntil}><DatePicker value={f.validUntil} min={toIsoDate(new Date())} onChange={(validUntil) => setF({ ...f, validUntil })} /></Field>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={save.isPending}>{offer ? 'Yadda saxla' : 'Təklifi göndər'}</Button>
          {onCancel && <Button type="button" variant="secondary" onClick={onCancel}>Ləğv et</Button>}
        </div>
      </FormStack>
    </form>
  );
}

export function RequestDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['requests', 'view', id], queryFn: () => api.get<RequestView>(`${B}/requests/${id}`), refetchInterval: 60_000 });
  if (q.isLoading) return <div className="mx-auto max-w-[1280px]"><Skeleton className="mb-6 h-14 w-1/2" /><Skeleton className="h-[420px] w-full" /></div>;
  if (q.isError || !q.data) {
    const nf = isApiError(q.error) && q.error.isNotFound;
    return <EmptyState kind={nf ? 'search' : 'error'} title={nf ? 'Sorğu tapılmadı' : undefined} description={nf ? 'Bu sorğu sizin şirkətə göndərilməyib.' : errorMessage(q.error)} action={<Button variant="secondary" onClick={() => void q.refetch()}>Yenidən yüklə</Button>} />;
  }
  return <Detail key={q.data.request.id} v={q.data} reload={() => void qc.invalidateQueries({ queryKey: ['requests'] })} />;
}
