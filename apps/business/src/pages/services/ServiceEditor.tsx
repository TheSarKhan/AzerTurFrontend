import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, ConfirmDialog, EmptyState, IconButton, Menu, Skeleton, Stepper, StatusText, useToast, type MenuItem } from '@aztrip/ui';
import type { TourBase, TourEditor } from '@aztrip/api';
import { errorMessage, isApiError } from '@aztrip/api';
import { Archive, ArchiveRestore, ArrowLeft, Copy, MoreHorizontal, Pause, Play, Send, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useBlocker, useNavigate, useParams, useSearchParams, type BlockerFunction } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { tourStatus } from '../../lib/labels';
import { useCategories } from '../../lib/reference';
import { StepBasic, StepDescription, StepFinish, StepOffer, StepPhotos, StepPricing, StepProgram, lines, type Day } from './editor/Steps';

const LIVE = ['PUBLISHED', 'SOLD_OUT'];
const SUBMITTABLE = ['DRAFT', 'REVISION_REQUIRED', 'REJECTED', 'PAUSED', 'EXPIRED'];
const LAST = 6;

const toDays = (t: TourEditor): Day[] => t.itinerary.map((d) => ({ title: d.title, description: d.description ?? '', meals: d.meals ?? '' }));
const toIncl = (t: TourEditor) => ({ included: t.included.join('\n'), excluded: t.excluded.join('\n') });

function Wizard({ initial }: { initial: TourEditor }) {
  const { me } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const cats = useCategories();
  const [params, setParams] = useSearchParams();
  const [tour, setTour] = useState(initial);
  const [base, setBase] = useState<TourBase>(initial.base);
  const [incl, setIncl] = useState(toIncl(initial));
  const [days, setDays] = useState<Day[]>(toDays(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<'archive' | 'pause' | 'live' | null>(null);
  const saved = useRef({ base: JSON.stringify(initial.base), incl: JSON.stringify(toIncl(initial)), days: JSON.stringify(toDays(initial)) });
  const prevStatus = useRef(initial.status);

  const step = Math.min(Math.max(Number(params.get('step') ?? 0) || 0, 0), LAST);
  const approved = me?.company?.status === 'APPROVED';
  const live = LIVE.includes(tour.status);
  const locked = tour.status === 'PENDING_REVIEW' || tour.status === 'ARCHIVED';
  const dirtyBase = JSON.stringify(base) !== saved.current.base;
  const dirtyIncl = JSON.stringify(incl) !== saved.current.incl;
  const dirtyDays = JSON.stringify(days) !== saved.current.days;
  const dirty = dirtyBase || dirtyIncl || dirtyDays;

  const apply = useCallback((t: TourEditor) => {
    setTour(t);
    qc.setQueryData(['tour', t.id], t);
    void qc.invalidateQueries({ queryKey: ['tours'] });
  }, [qc]);

  useEffect(() => {
    if (prevStatus.current !== tour.status && tour.status === 'PENDING_REVIEW' && LIVE.includes(prevStatus.current)) toast.show({ tone: 'info', title: 'Elan yenidən yoxlamaya göndərildi', description: 'Əsas məlumat dəyişdiyi üçün moderator təsdiqləyənə qədər axtarışda görünmür.', duration: 9000 });
    prevStatus.current = tour.status;
  }, [tour.status, toast]);

  /** Saves whatever changed. Returns false when the step cannot be left (missing required value or server error). */
  const persist = useCallback(async (): Promise<boolean> => {
    if (locked || !dirty) return true;
    setSaving(true);
    try {
      if (dirtyBase) {
        const e: Record<string, string> = {};
        if (!base.title.trim()) e.title = 'Ad tələb olunur';
        if (!base.categoryId) e.categoryId = 'Kateqoriya seçin';
        setErrors(e);
        if (Object.keys(e).length) { setParams({ step: '0' }, { replace: true }); return false; }
        const t = await api.put<TourEditor>(`${B}/tours/${tour.id}`, { ...base, title: base.title.trim() });
        apply(t);
        saved.current.base = JSON.stringify(base);
      }
      if (dirtyIncl) {
        apply(await api.put<TourEditor>(`${B}/tours/${tour.id}/inclusions`, { included: lines(incl.included), excluded: lines(incl.excluded) }));
        saved.current.incl = JSON.stringify(incl);
      }
      if (dirtyDays) {
        const bad = days.findIndex((d) => !d.title.trim());
        if (bad >= 0) { toast.show({ tone: 'danger', title: `Gün ${bad + 1}: başlıq tələb olunur` }); setParams({ step: '4' }, { replace: true }); return false; }
        apply(await api.put<TourEditor>(`${B}/tours/${tour.id}/itinerary`, days.map((d, i) => ({ dayNumber: i + 1, title: d.title.trim(), description: d.description.trim() || null, meals: d.meals.trim() || null }))));
        saved.current.days = JSON.stringify(days);
      }
      setErrors({});
      return true;
    } catch (e) {
      toast.show({ tone: 'danger', title: 'Saxlamaq alınmadı', description: errorMessage(e) });
      return false;
    } finally {
      setSaving(false);
    }
  }, [locked, dirty, dirtyBase, dirtyIncl, dirtyDays, base, incl, days, tour.id, apply, toast, setParams]);

  const goTo = async (n: number) => {
    if (n === step) return;
    if (!live && !(await persist())) return;
    setParams({ step: String(n) }, { replace: true });
  };

  const act = useMutation({
    mutationFn: async (action: string) => {
      if (action === 'submit' && !(await persist())) throw new Error('__stay__');
      return api.post<TourEditor>(`${B}/tours/${tour.id}/${action}`);
    },
    onSuccess: (t, action) => {
      apply(t);
      toast.show({ tone: 'success', title: { submit: 'Xidmət moderasiyaya göndərildi', withdraw: 'Yoxlama geri çəkildi', pause: 'Xidmət dayandırıldı', resume: 'Xidmət davam etdirildi', archive: 'Xidmət arxivləndi', unarchive: 'Xidmət arxivdən çıxarıldı' }[action] ?? 'Hazırdır' });
      if (action === 'submit' || action === 'archive') nav('/services');
    },
    onError: (e) => {
      if (e instanceof Error && e.message === '__stay__') return;
      toast.show({ tone: 'danger', title: isApiError(e) && e.code === 'TOUR_INCOMPLETE' ? 'Məlumatlar tam deyil' : errorMessage(e), description: isApiError(e) && e.code === 'TOUR_INCOMPLETE' ? Object.values(e.fields).join('. ') : undefined });
    },
    onSettled: () => setConfirm(null),
  });
  const duplicate = useMutation({ mutationFn: () => api.post<TourEditor>(`${B}/tours/${tour.id}/duplicate`), onSuccess: (t) => { void qc.invalidateQueries({ queryKey: ['tours'] }); nav(`/services/${t.id}`); } });

  const isExcursion = cats.data?.find((c) => c.id === base.categoryId)?.code === 'EXCURSION';
  const today = new Date().toISOString().slice(0, 10);
  const departureOk = tour.departures.some((d) => d.status === 'OPEN' && d.departureDate >= today && d.capacity > 0 && d.prices.some((p) => p.roomOptionId === null));
  const descOk = (base.description ?? '').length >= 50;
  const placeOk = Boolean(base.countryId && base.cityId && base.durationDays);
  const progOk = isExcursion || days.length > 0;
  const termsOk = Boolean(base.paymentTerms && base.cancellationTerms);
  const photosOk = tour.media.length > 0;
  const checks = useMemo(() => [
    { label: 'Ölkə, şəhər və müddət', ok: placeOk, step: 0 },
    { label: 'Ətraflı təsvir (ən azı 50 simvol)', ok: descOk, step: 1 },
    { label: 'Qiymətli və boş yerli gələcək tarix', ok: departureOk, step: 3 },
    { label: isExcursion ? 'Gün-gün proqram (ekskursiya üçün məcburi deyil)' : 'Gün-gün proqram', ok: progOk, step: 4 },
    { label: 'Ən azı 1 şəkil', ok: photosOk, step: 5 },
    { label: 'Ödəniş və ləğv şərtləri', ok: termsOk, step: 6 },
  ], [placeOk, descOk, departureOk, progOk, photosOk, termsOk, isExcursion]);
  const ready = checks.every((c) => c.ok);

  const steps = [
    { label: 'Əsas məlumat', done: Boolean(base.title && base.categoryId) && placeOk },
    { label: 'Təsvir', done: descOk },
    { label: 'Otel və uçuş', done: Boolean(base.hotelName || base.flightInfo), optional: true },
    { label: 'Qiymət və tarixlər', done: departureOk },
    { label: 'Proqram', done: days.length > 0 },
    { label: 'Şəkillər', done: photosOk },
    { label: 'Şərtlər və göndərmə', done: termsOk },
  ];

  const shouldBlock = useCallback<BlockerFunction>(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname, [dirty]);
  const blocker = useBlocker(shouldBlock);
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const menu: MenuItem[] = [];
  if (tour.status === 'PENDING_REVIEW') menu.push({ label: 'Yoxlamanı geri çək', icon: <Undo2 size={16} />, onSelect: () => act.mutate('withdraw') });
  if (live) menu.push({ label: 'Dayandır', icon: <Pause size={16} />, onSelect: () => setConfirm('pause') });
  if (tour.status === 'PAUSED') menu.push({ label: 'Davam et', icon: <Play size={16} />, disabled: !approved, reason: 'Şirkət təsdiqlənməyib', onSelect: () => act.mutate('resume') });
  menu.push({ label: 'Dublikat et', icon: <Copy size={16} />, onSelect: () => duplicate.mutate() });
  menu.push(tour.status === 'ARCHIVED' ? { label: 'Arxivdən çıxar', icon: <ArchiveRestore size={16} />, onSelect: () => act.mutate('unarchive'), separatorBefore: true } : { label: 'Arxivlə', icon: <Archive size={16} />, destructive: true, separatorBefore: true, onSelect: () => setConfirm('archive') });

  const st = tourStatus[tour.status];
  const stepProps = { base, setBase, errors };
  const submittable = SUBMITTABLE.includes(tour.status);

  const saveLive = async () => { if (await persist()) toast.show({ tone: 'success', title: 'Dəyişikliklər saxlanıldı' }); };

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-4 lg:h-[calc(100dvh-8rem)] lg:min-h-[560px]">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/services" aria-label="Xidmətlərə qayıt" className="flex size-10 shrink-0 items-center justify-center rounded-control border border-line-input bg-white text-fg-2 hover:bg-page-alt"><ArrowLeft size={18} /></Link>
          <div className="min-w-0">
            <h1 className="type-p-section truncate text-fg">{base.title || 'Yeni xidmət'}</h1>
            <StatusText tone={st?.tone}>{st?.label ?? tour.status}</StatusText>
          </div>
        </div>
        <Menu label="Xidmət əməliyyatları" items={menu} trigger={<IconButton label="Digər əməliyyatlar" variant="bordered"><MoreHorizontal size={20} /></IconButton>} />
      </header>

      {tour.status === 'PENDING_REVIEW' && <Alert tone="info" title="Elan yoxlamadadır">Yoxlama bitənə qədər redaktə bağlıdır. Dəyişiklik üçün menyudan yoxlamanı geri çəkin.</Alert>}
      {tour.status === 'ARCHIVED' && <Alert tone="info" title="Xidmət arxivdədir">Redaktə üçün menyudan arxivdən çıxarın.</Alert>}
      {live && <Alert tone="warning" title="Yayımdakı elan">Dəyişikliklər "Dəyişiklikləri saxla" basılana qədər saxlanılmır. Əsas məlumat dəyişərsə elan yenidən yoxlamaya göndərilir.</Alert>}
      {(tour.status === 'REVISION_REQUIRED' || tour.status === 'REJECTED') && tour.statusReason && <Alert tone={tour.status === 'REJECTED' ? 'danger' : 'warning'} title={tour.status === 'REJECTED' ? 'Elan rədd edilib' : 'Düzəliş tələb olunur'}>{tour.statusReason}</Alert>}

      <Card padded={false} className="flex min-h-0 flex-1 flex-col">
        <div className="border-b border-line px-4 pb-3 pt-4 md:px-6">
          <Stepper steps={steps} current={step} onSelect={(i) => void goTo(i)} />
        </div>

        <fieldset disabled={locked} className="m-0 min-h-0 flex-1 overflow-y-auto border-0 p-4 md:p-6">
          {step === 0 && <StepBasic {...stepProps} />}
          {step === 1 && <StepDescription {...stepProps} incl={incl} setIncl={setIncl} />}
          {step === 2 && <StepOffer {...stepProps} />}
          {step === 3 && <StepPricing {...stepProps} tour={tour} onTour={apply} locked={locked} />}
          {step === 4 && <StepProgram days={days} setDays={setDays} optional={isExcursion} />}
          {step === 5 && <StepPhotos tour={tour} onTour={apply} locked={locked} />}
          {step === 6 && <StepFinish {...stepProps} checks={checks} go={(n) => void goTo(n)} />}
        </fieldset>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <Button variant="secondary" iconStart={<ArrowLeft size={18} />} disabled={step === 0} onClick={() => void goTo(step - 1)}>Geri</Button>
            <span role="status" className="type-caption hidden text-muted sm:inline">{saving ? 'Saxlanılır…' : dirty ? (live ? 'Saxlanılmamış dəyişikliklər var' : 'Dəyişikliklər keçid zamanı saxlanılır') : 'Hamısı saxlanılıb'}</span>
          </div>
          <div className="flex items-center gap-3">
            {!live && !locked && <Button variant="tertiary" loading={saving} onClick={async () => { if (await persist()) nav('/services'); }}>Saxla və çıx</Button>}
            {live && <Button variant="secondary" disabled={!dirty} loading={saving} onClick={() => setConfirm('live')}>Dəyişiklikləri saxla</Button>}
            {step < LAST ? (
              <Button iconEnd={<ArrowLeft size={18} className="rotate-180" />} loading={saving} onClick={() => void goTo(step + 1)}>Növbəti</Button>
            ) : submittable ? (
              <Button iconStart={<Send size={18} />} loading={act.isPending && act.variables === 'submit'} disabled={!ready || !approved} title={!approved ? 'Şirkət təsdiqlənməyib' : !ready ? 'Hazırlıq siyahısını tamamlayın' : undefined} onClick={() => act.mutate('submit')}>Moderasiyaya göndər</Button>
            ) : null}
          </div>
        </footer>
      </Card>

      <ConfirmDialog open={confirm === 'live'} onClose={() => setConfirm(null)} onConfirm={() => { setConfirm(null); void saveLive(); }} title="Dəyişiklikləri saxla" description="Əsas məlumat (ad, təsvir, istiqamət, otel, proqram, şərtlər) dəyişdirilibsə elan moderator təsdiqləyənə qədər axtarışdan çıxacaq." confirmLabel="Saxla" />
      <ConfirmDialog open={confirm === 'archive' || confirm === 'pause'} onClose={() => setConfirm(null)} destructive={confirm === 'archive'} title={confirm === 'archive' ? 'Xidməti arxivlə' : 'Xidməti dayandır'} description={confirm === 'archive' ? 'Xidmət axtarışdan çıxarılacaq. Aktiv rezervasiyası olan xidmət arxivlənmir.' : 'Xidmət axtarışdan müvəqqəti çıxarılacaq, istədiyiniz vaxt davam etdirə bilərsiniz.'} confirmLabel={confirm === 'archive' ? 'Arxivlə' : 'Dayandır'} loading={act.isPending} onConfirm={() => confirm && confirm !== 'live' && act.mutate(confirm)} />
      <ConfirmDialog open={blocker.state === 'blocked'} onClose={() => blocker.reset?.()} onConfirm={() => blocker.proceed?.()} destructive title="Səhifədən çıxmaq istəyirsiniz?" description="Saxlanılmamış dəyişikliklər var. Çıxsanız itə bilər." confirmLabel="Çıx" cancelLabel="Qal" />
    </div>
  );
}

export function ServiceEditorPage() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['tour', id], queryFn: () => api.get<TourEditor>(`${B}/tours/${id}`), staleTime: 0, gcTime: 0 });
  if (q.isLoading) return <div className="mx-auto flex max-w-[1100px] flex-col gap-4"><Skeleton className="h-10 w-1/3" /><Skeleton className="h-[520px] w-full" /></div>;
  if (q.isError || !q.data) return <EmptyState kind={isApiError(q.error) && q.error.isNotFound ? 'search' : 'error'} title={isApiError(q.error) && q.error.isNotFound ? 'Xidmət tapılmadı' : undefined} description={isApiError(q.error) && q.error.isNotFound ? 'Bu xidmət silinib və ya sizin şirkətə aid deyil.' : errorMessage(q.error)} action={<Button variant="secondary" onClick={() => void q.refetch()}>Yenidən yüklə</Button>} />;
  return <Wizard key={q.data.id} initial={q.data} />;
}
