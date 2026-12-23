import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, CardHeader, ConfirmDialog, DescriptionList, EmptyState, Field, PageHeader, Skeleton, Textarea, formatDate, formatMoney, useToast, Facts } from '@aztrip/ui';
import type { Page } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { Ban, Check, Undo2, X, PlaneTakeoff, MapPin, CalendarDays, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { StatusPill } from '../../components/StatusPill';
import { api, A } from '../../lib/api';
import { tourStatusLabels } from '../../lib/labels';
import type { ModerationRow, TourPreview } from '../../lib/types';

const fileUrl = (id: string) => `${import.meta.env.VITE_API_URL ?? ''}/api/v1/public/files/${id}`;
const dash = (v: string | number | null | undefined) => (v !== null && v !== undefined && String(v).trim() !== '' ? v : <span className="text-muted">Göstərilməyib</span>);

type Decision = 'APPROVE' | 'REQUEST_REVISION' | 'REJECT' | 'TAKE_DOWN';
const decisionMeta: Record<Decision, { label: string; confirm: string; needsReason: boolean; destructive?: boolean }> = {
  APPROVE: { label: 'Təsdiq et', confirm: 'Tur marketplace-də yayımlanacaq.', needsReason: false },
  REQUEST_REVISION: { label: 'Düzəliş istə', confirm: 'Şirkət düzəliş edib yenidən göndərəcək. Səbəb ona göstəriləcək.', needsReason: true },
  REJECT: { label: 'Rədd et', confirm: 'Tur rədd ediləcək. Səbəb şirkətə göstəriləcək.', needsReason: true, destructive: true },
  TAKE_DOWN: { label: 'Yayımdan götür', confirm: 'Tur marketplace-dən götürüləcək. Səbəb şirkətə göstəriləcək.', needsReason: true, destructive: true },
};

function DecisionDialog({ decision, loading, onClose, onConfirm }: { decision: Decision; loading: boolean; onClose: () => void; onConfirm: (reason: string) => void }) {
  const m = decisionMeta[decision];
  const [reason, setReason] = useState('');
  const missing = m.needsReason && !reason.trim();
  return (
    <ConfirmDialog open onClose={onClose} onConfirm={() => !missing && onConfirm(reason.trim())} title={`${m.label}?`} description={m.confirm} confirmLabel={m.label} destructive={m.destructive} loading={loading}>
      <Field label={m.needsReason ? 'Səbəb' : 'Qeyd (istəyə görə)'} required={m.needsReason} helper={missing ? 'Səbəb yazmadan davam etmək olmaz' : undefined}>
        <Textarea rows={3} maxLength={2000} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
    </ConfirmDialog>
  );
}

export function TourReviewPage() {
  const { tourId } = useParams();
  const { can } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const [pending, setPending] = useState<Decision | null>(null);

  const tour = useQuery({ queryKey: ['moderation', 'tour', tourId], queryFn: () => api.get<TourPreview>(`${A}/moderation/tours/${tourId}`), enabled: Boolean(tourId) });
  // the open request for this tour, if any: only a PENDING request can be decided
  const queue = useQuery({ queryKey: ['moderation', 'pending-for', tourId], queryFn: () => api.get<Page<ModerationRow>>(`${A}/moderation`, { status: 'PENDING', size: 100 }), enabled: Boolean(tourId) });
  const request = queue.data?.items.find((r) => r.tourId === tourId);

  const done = (msg: string) => { setPending(null); void qc.invalidateQueries({ queryKey: ['moderation'] }); void qc.invalidateQueries({ queryKey: ['dashboard'] }); toast.show({ tone: 'success', title: msg }); };
  const fail = (e: unknown) => { setPending(null); toast.show({ tone: 'danger', title: 'Əməliyyat alınmadı', description: errorMessage(e) }); };
  const decide = useMutation({
    mutationFn: ({ decision, reason }: { decision: Decision; reason: string }) =>
      decision === 'TAKE_DOWN'
        ? api.post(`${A}/moderation/tours/${tourId}/take-down`, { reason })
        : api.post(`${A}/moderation/${request!.id}/decision`, { decision, reason: reason || null }),
    onSuccess: () => done('Qərar qeyd olundu'),
    onError: fail,
  });

  const t = tour.data;
  if (tour.isError && !t) return <EmptyState kind="error" title="Tur yüklənmədi" description={errorMessage(tour.error)} action={<Button onClick={() => void tour.refetch()}>Yenidən cəhd et</Button>} />;
  if (!t) return <div className="grid gap-4"><Skeleton className="h-16 w-1/2" /><Skeleton className="h-64 w-full" /></div>;

  const canModerate = can('platform.listings.moderate');
  const buttons: { d: Decision; variant: 'primary' | 'secondary' | 'danger'; icon: React.ReactNode }[] = [];
  if (request) buttons.push({ d: 'APPROVE', variant: 'primary', icon: <Check size={18} /> }, { d: 'REQUEST_REVISION', variant: 'secondary', icon: <Undo2 size={18} /> }, { d: 'REJECT', variant: 'danger', icon: <X size={18} /> });
  if (t.status === 'PUBLISHED') buttons.push({ d: 'TAKE_DOWN', variant: 'danger', icon: <Ban size={18} /> });

  return (
    <>
      <PageHeader
        title={t.title}
        description={t.company ? t.company.name : undefined}
        breadcrumbs={[{ label: 'İdarə paneli', to: '/' }, { label: 'Moderasiya', to: '/moderation' }, { label: t.title }]}
        actions={canModerate ? buttons.map((b) => <Button key={b.d} variant={b.variant} iconStart={b.icon} onClick={() => setPending(b.d)}>{decisionMeta[b.d].label}</Button>) : undefined}
      />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <StatusPill tone={t.status === 'PUBLISHED' ? 'success' : t.status === 'PENDING_REVIEW' ? 'warning' : 'neutral'}>{tourStatusLabels[t.status] ?? t.status}</StatusPill>
        {request?.resubmission && <StatusPill tone="info">Yenidən göndərilib</StatusPill>}
        {t.company && <Link to={`/companies/${t.company.id}`} className="type-p-body font-semibold text-primary hover:underline">Şirkət səhifəsi</Link>}
      </div>
      {queue.isSuccess && !request && t.status === 'PENDING_REVIEW' && <Alert tone="warning" className="mb-6">Bu tur üçün gözləyən moderasiya sorğusu tapılmadı.</Alert>}

      {t.media.length > 0 && (
        <div className="mb-6 flex gap-3 overflow-x-auto pb-1">
          {t.media.map((m) => <img key={m.id} src={fileUrl(m.fileId)} alt={m.alt ?? t.title} className="h-40 w-auto shrink-0 rounded-card border border-line object-cover" loading="lazy" />)}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Əsas məlumat" />
          <DescriptionList items={[
            { label: 'Kateqoriya', value: dash(t.category) },
            { label: 'İstiqamət', value: dash([t.city, t.country].filter(Boolean).join(', ')) },
            { label: 'Çıxış', value: t.origin || t.departurePoint ? <Facts items={[[PlaneTakeoff, t.origin], [MapPin, t.departurePoint]]} /> : dash(null) },
            { label: 'Müddət', value: t.durationDays ? `${t.durationDays} gün${t.durationNights ? ` / ${t.durationNights} gecə` : ''}` : dash(null) },
            { label: 'Qiymət', value: t.price !== null ? <span className="num">{formatMoney(t.price, t.currency)}{t.discountPercent ? ` (−${t.discountPercent}%)` : ''}</span> : dash(null) },
            { label: 'Otel', value: dash(t.hotelName ? `${t.hotelName}${t.hotelStars ? `, ${t.hotelStars}★` : ''}` : null) },
            { label: 'Qida', value: dash(t.mealPlan) },
            { label: 'Aviabilet', value: dash(t.flightInfo) },
            { label: 'Transfer', value: t.transferIncluded ? (t.transferInfo || 'Daxildir') : 'Daxil deyil' },
          ]} />
        </Card>
        <Card>
          <CardHeader title="Təsvir və şərtlər" />
          <DescriptionList items={[
            { label: 'Qısa təsvir', value: dash(t.summary) },
            { label: 'Ətraflı təsvir', value: <span className="whitespace-pre-line">{dash(t.description)}</span> },
            { label: 'Ödəniş şərtləri', value: dash(t.paymentTerms) },
            { label: 'Ləğv şərtləri', value: dash(t.cancellationTerms) },
          ]} />
        </Card>
        <Card>
          <CardHeader title="Proqram" />
          {t.itinerary.length === 0 ? <EmptyState compact kind="empty" title="Proqram əlavə edilməyib" /> : (
            <ol className="divide-y divide-line">
              {t.itinerary.map((d) => <li key={d.dayNumber} className="py-3"><p className="font-semibold text-fg">{d.dayNumber}-ci gün: {d.title}</p>{d.description && <p className="type-p-body text-fg-2">{d.description}</p>}</li>)}
            </ol>
          )}
        </Card>
        <Card>
          <CardHeader title="Daxildir / daxil deyil" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div><p className="type-label mb-2 text-fg-2">Daxildir</p>{t.included.length ? <ul className="list-disc pl-5 type-p-body text-fg">{t.included.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="text-muted">Göstərilməyib</p>}</div>
            <div><p className="type-label mb-2 text-fg-2">Daxil deyil</p>{t.excluded.length ? <ul className="list-disc pl-5 type-p-body text-fg">{t.excluded.map((x) => <li key={x}>{x}</li>)}</ul> : <p className="text-muted">Göstərilməyib</p>}</div>
          </div>
          <p className="type-label mb-2 mt-5 text-fg-2">Çıxış tarixləri</p>
          {t.departures.length === 0 ? <p className="text-muted">Tarix əlavə edilməyib</p> : <ul className="type-p-body text-fg">{t.departures.slice(0, 8).map((d) => <li key={d.id}><Facts items={d.departureDate ? [[CalendarDays, `${formatDate(d.departureDate)}${d.returnDate ? ` – ${formatDate(d.returnDate)}` : ''}`], [Users, `${d.available} yer`]] : [[CalendarDays, 'Tarixsiz, müştəri istədiyi günü yazır']]} /></li>)}</ul>}
        </Card>
      </div>

      {pending && <DecisionDialog decision={pending} loading={decide.isPending} onClose={() => setPending(null)} onConfirm={(reason) => decide.mutate({ decision: pending, reason })} />}
    </>
  );
}
