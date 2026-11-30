import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, ConfirmDialog, Drawer, EmptyState, IconButton, Menu, ProgressRing, Skeleton, categorical, formatDate, formatMoney, statusColors, useToast, type MenuItem } from '@aztrip/ui';
import type { TourBase, TourEditor } from '@aztrip/api';
import { errorMessage, isApiError } from '@aztrip/api';
import { Archive, ArchiveRestore, ArrowLeft, BedDouble, CalendarDays, Check, CircleCheck, Clock, Copy, Eye, FileText, Image as ImageIcon, Info, MapPin, MoreHorizontal, Pause, Pencil, Play, Plane, Route, Send, Star, Tag, Undo2, X, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useBlocker, useNavigate, useParams, useSearchParams, type BlockerFunction } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { mealPlans, tourStatus } from '../../lib/labels';
import { fileUrl, useCategories, useCities, useCountries } from '../../lib/reference';
import { StepBasic, StepDescription, StepOffer, StepPhotos, StepPricing, StepProgram, StepTerms, lines, type Day } from './editor/Steps';

const LIVE = ['PUBLISHED', 'SOLD_OUT'];
const SUBMITTABLE = ['DRAFT', 'REVISION_REQUIRED', 'REJECTED', 'PAUSED', 'EXPIRED'];

type Section = 'basic' | 'description' | 'program' | 'pricing' | 'offer' | 'photos' | 'terms';
const SECTIONS: Section[] = ['basic', 'description', 'program', 'pricing', 'offer', 'photos', 'terms'];
const TITLES: Record<Section, string> = { basic: 'Əsas məlumatlar', description: 'Təsvir və daxil olanlar', program: 'Təyinat və proqram', pricing: 'Tarix və qiymətlər', offer: 'Otel, uçuş və transfer', photos: 'Şəkillər', terms: 'Şərtlər və qaydalar' };
const WIDTH: Record<Section, number> = { basic: 640, description: 640, program: 760, pricing: 900, offer: 640, photos: 900, terms: 640 };

const toDays = (t: TourEditor): Day[] => t.itinerary.map((d) => ({ title: d.title, description: d.description ?? '', meals: d.meals ?? '' }));
const toIncl = (t: TourEditor) => ({ included: t.included.join('\n'), excluded: t.excluded.join('\n') });

const pillTone = { success: 'bg-[#DCFCE7] text-[#15803D]', warning: 'bg-[#FEF3C7] text-[#A16207]', danger: 'bg-[#FEE2E2] text-[#B91C1C]', info: 'bg-[#DBEAFE] text-[#1D4ED8]', neutral: 'border border-line bg-white text-fg-2' } as const;

function Muted({ children }: { children: ReactNode }) {
  return <p className="type-p-body text-fg-2">{children}</p>;
}

function Chip({ children, icon: Icon }: { children: ReactNode; icon?: LucideIcon }) {
  return <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#FED7AA] bg-selected px-2.5 py-1 text-xs font-semibold text-primary">{Icon && <Icon size={13} aria-hidden="true" />}<span className="truncate">{children}</span></span>;
}

function SectionCard({ icon: Icon, title, hint, state, onEdit, readOnly, children }: { icon: LucideIcon; title: string; hint: string; state: 'done' | 'todo' | 'optional'; onEdit: () => void; readOnly: boolean; children: ReactNode }) {
  return (
    <Card>
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C] [&>svg]:size-5" aria-hidden="true"><Icon /></span>
        <div className="min-w-0 flex-1">
          <h2 className="type-p-card flex items-center gap-2 text-fg">
            <span>{title}</span>
            {state === 'done' && <CircleCheck size={18} className="shrink-0 text-success" aria-label="Tamamdır" />}
            {state === 'todo' && <span className="size-4 shrink-0 rounded-full border-2 border-[#F59E0B]" role="img" aria-label="Tamamlanmayıb" />}
          </h2>
          <p className="type-p-body text-fg-2">{hint}</p>
        </div>
        <IconButton label={readOnly ? `${title}: bax` : `${title}: redaktə et`} variant="bordered" onClick={onEdit} className="shrink-0">{readOnly ? <Eye size={18} /> : <Pencil size={18} />}</IconButton>
      </div>
      <div className="mt-4 border-t border-line pt-4">{children}</div>
    </Card>
  );
}

function Hub({ initial }: { initial: TourEditor }) {
  const { me } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const cats = useCategories();
  const countries = useCountries();
  const [params, setParams] = useSearchParams();
  const [tour, setTour] = useState(initial);
  const [base, setBase] = useState<TourBase>(initial.base);
  const [incl, setIncl] = useState(toIncl(initial));
  const [days, setDays] = useState<Day[]>(toDays(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<'archive' | 'pause' | 'live' | 'discard' | null>(null);
  const saved = useRef({ base: JSON.stringify(initial.base), incl: JSON.stringify(toIncl(initial)), days: JSON.stringify(toDays(initial)) });
  const prevStatus = useRef(initial.status);
  const cities = useCities(base.countryId);

  const sParam = params.get('s') as Section | null;
  const section = sParam && SECTIONS.includes(sParam) ? sParam : null;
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

  const open = (s: Section) => setParams({ s }, { replace: true });
  const closeNow = () => setParams({}, { replace: true });
  const open_ = (s: Section) => () => open(s);

  /** Saves whatever changed. Returns false when it cannot (missing required value or server error). */
  const persist = useCallback(async (): Promise<boolean> => {
    if (locked || !dirty) return true;
    setSaving(true);
    try {
      if (dirtyBase) {
        const e: Record<string, string> = {};
        if (!base.title.trim()) e.title = 'Ad tələb olunur';
        if (!base.categoryId) e.categoryId = 'Kateqoriya seçin';
        setErrors(e);
        if (Object.keys(e).length) { setParams({ s: 'basic' }, { replace: true }); return false; }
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
        if (bad >= 0) { toast.show({ tone: 'danger', title: `Gün ${bad + 1}: başlıq tələb olunur` }); setParams({ s: 'program' }, { replace: true }); return false; }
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

  const saveSection = async () => {
    if (await persist()) { toast.show({ tone: 'success', title: 'Dəyişikliklər saxlanıldı' }); closeNow(); }
  };
  const requestClose = () => (dirty ? setConfirm('discard') : closeNow());
  const discard = () => {
    setBase(JSON.parse(saved.current.base) as TourBase);
    setIncl(JSON.parse(saved.current.incl) as typeof incl);
    setDays(JSON.parse(saved.current.days) as Day[]);
    setErrors({});
    setConfirm(null);
    closeNow();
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

  // ---- readiness ----
  const catCode = cats.data?.find((c) => c.id === base.categoryId)?.code;
  const isExcursion = catCode === 'EXCURSION';
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = tour.departures.filter((d) => d.status === 'OPEN' && d.departureDate >= today).sort((a, b) => a.departureDate.localeCompare(b.departureDate));
  const departureOk = upcoming.some((d) => d.capacity > 0 && d.prices.some((p) => p.roomOptionId === null));
  const descOk = (base.description ?? '').length >= 50;
  const placeOk = Boolean(base.countryId && base.cityId && base.durationDays);
  const basicOk = Boolean(base.title.trim() && base.categoryId) && placeOk;
  const progOk = isExcursion || days.length > 0;
  const termsOk = Boolean(base.paymentTerms && base.cancellationTerms);
  const photosOk = tour.media.length > 0;
  const checks = useMemo(() => [
    { label: 'Əsas məlumat, ölkə, şəhər və müddət', ok: basicOk, s: 'basic' as Section },
    { label: 'Ətraflı təsvir (ən azı 50 simvol)', ok: descOk, s: 'description' as Section },
    { label: isExcursion ? 'Gün-gün proqram (ekskursiya üçün məcburi deyil)' : 'Gün-gün proqram', ok: progOk, s: 'program' as Section },
    { label: 'Qiymətli və boş yerli gələcək tarix', ok: departureOk, s: 'pricing' as Section },
    { label: 'Ən azı 1 şəkil', ok: photosOk, s: 'photos' as Section },
    { label: 'Ödəniş və ləğv şərtləri', ok: termsOk, s: 'terms' as Section },
  ], [basicOk, descOk, progOk, departureOk, photosOk, termsOk, isExcursion]);
  const doneCount = checks.filter((c) => c.ok).length;
  const percent = Math.round((doneCount / checks.length) * 100);
  const ready = doneCount === checks.length;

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
  const submittable = SUBMITTABLE.includes(tour.status);
  const stepProps = { base, setBase, errors };

  // ---- summaries ----
  const catName = cats.data?.find((c) => c.id === base.categoryId)?.nameAz;
  const countryName = countries.data?.find((c) => c.id === base.countryId)?.nameAz;
  const cityName = cities.data?.find((c) => c.id === base.cityId)?.nameAz;
  const place = [cityName, countryName].filter(Boolean).join(', ');
  const duration = base.durationDays ? `${base.durationDays} gün${base.durationNights !== null ? ` / ${base.durationNights} gecə` : ''}` : null;
  const cover = fileUrl(tour.coverFileId ?? tour.media[0]?.fileId);
  const next = upcoming[0];
  const meal = mealPlans.find(([v]) => v === base.mealPlan)?.[1];
  const priceCaption = base.priceMode === 'PER_PACKAGE' ? 'paket üçün' : 'nəfər başına';
  const clamp = (s: string | null) => (s && s.trim() ? <p className="type-p-body line-clamp-3 text-fg">{s}</p> : <Muted>Daxil edilməyib</Muted>);

  const footer = section && !locked && section !== 'photos'
    ? <><Button variant="secondary" onClick={requestClose}>Ləğv et</Button><Button loading={saving} disabled={!dirty} onClick={() => (live ? setConfirm('live') : void saveSection())}>Saxla</Button></>
    : undefined;

  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <header className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3">
        <Link to="/services" aria-label="Xidmətlərə qayıt" className="flex size-11 shrink-0 items-center justify-center rounded-control border border-line-input bg-white text-fg-2 hover:bg-page-alt"><ArrowLeft size={18} /></Link>
        <div className="min-w-0 flex-1 basis-64">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="type-p-title truncate text-fg">{base.title || 'Yeni xidmət'}</h1>
            <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${pillTone[st?.tone ?? 'neutral']}`}>{st?.label ?? tour.status}</span>
          </div>
          <p className="type-p-body mt-0.5 text-fg-2">{submittable ? 'Bölmələri tamamlayın, sonra moderasiyaya göndərin. ' : ''}Son yenilənmə: {formatDate(tour.updatedAt)}.</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="flex items-center gap-3">
            <ProgressRing value={percent} size={56} label="Tamamlanma" color={ready ? statusColors.success : categorical[0]} />
            <div className="hidden sm:block"><p className="type-p-card text-fg">Tamamlanma</p><p className="type-caption text-muted">{doneCount}/{checks.length} bölmə</p></div>
          </div>
          {submittable && <Button size="lg" iconStart={<Send size={18} />} loading={act.isPending && act.variables === 'submit'} disabled={!ready || !approved} title={!approved ? 'Şirkət təsdiqlənməyib' : !ready ? 'Hazırlıq siyahısını tamamlayın' : undefined} onClick={() => act.mutate('submit')}>Moderasiyaya göndər</Button>}
          <Menu label="Xidmət əməliyyatları" items={menu} trigger={<IconButton label="Digər əməliyyatlar" variant="bordered"><MoreHorizontal size={20} /></IconButton>} />
        </div>
      </header>

      <div className="mb-6 flex flex-col gap-3 empty:hidden">
        {tour.status === 'PENDING_REVIEW' && <Alert tone="info" title="Elan yoxlamadadır">Yoxlama bitənə qədər redaktə bağlıdır. Dəyişiklik üçün menyudan yoxlamanı geri çəkin.</Alert>}
        {tour.status === 'ARCHIVED' && <Alert tone="info" title="Xidmət arxivdədir">Redaktə üçün menyudan arxivdən çıxarın.</Alert>}
        {live && <Alert tone="warning" title="Yayımdakı elan">Əsas məlumat (ad, təsvir, istiqamət, otel, proqram, şərtlər) dəyişərsə elan moderator təsdiqləyənə qədər axtarışdan çıxır.</Alert>}
        {!approved && submittable && <Alert tone="warning" title="Şirkət hələ təsdiqlənməyib">Xidmət göndərmək üçün əvvəlcə Şirkət səhifəsində qeydiyyatı tamamlayın.</Alert>}
        {(tour.status === 'REVISION_REQUIRED' || tour.status === 'REJECTED') && tour.statusReason && <Alert tone={tour.status === 'REJECTED' ? 'danger' : 'warning'} title={tour.status === 'REJECTED' ? 'Elan rədd edilib' : 'Düzəliş tələb olunur'}>{tour.statusReason}</Alert>}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid items-start gap-6 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-6">
            <SectionCard icon={Info} title="Əsas məlumatlar" hint="Ad, kateqoriya, istiqamət və müddət." state={basicOk ? 'done' : 'todo'} onEdit={open_('basic')} readOnly={locked}>
              <p className="type-p-card mb-2 text-fg">{base.title || 'Ad daxil edilməyib'}</p>
              {catName && <div className="mb-3"><Chip>{catName}</Chip></div>}
              <ul className="flex flex-col gap-2 text-sm text-fg-2">
                <li className="flex items-center gap-2"><MapPin size={16} className="shrink-0 text-muted" aria-hidden="true" />{place || 'İstiqamət seçilməyib'}</li>
                <li className="flex items-center gap-2"><CalendarDays size={16} className="shrink-0 text-muted" aria-hidden="true" />{duration ?? 'Müddət daxil edilməyib'}</li>
              </ul>
            </SectionCard>
            <SectionCard icon={Route} title="Təyinat və proqram" hint="Gün-gün səyahət planı." state={progOk && days.length > 0 ? 'done' : isExcursion ? 'optional' : 'todo'} onEdit={open_('program')} readOnly={locked}>
              {days.length === 0 ? <Muted>{isExcursion ? 'Proqram əlavə edilməyib. Ekskursiya üçün məcburi deyil.' : 'Proqram əlavə edilməyib.'}</Muted> : (
                <div className="flex flex-wrap gap-2">
                  {days.slice(0, 3).map((d, i) => <span key={i} className="inline-flex max-w-full items-center rounded-full border border-line bg-page-alt px-3 py-1 text-sm text-fg"><span className="truncate">{i + 1}. {d.title || 'Başlıqsız'}</span></span>)}
                  {days.length > 3 && <span className="inline-flex items-center rounded-full border border-line bg-white px-3 py-1 text-sm font-semibold text-fg-2">+{days.length - 3}</span>}
                </div>
              )}
            </SectionCard>
            <SectionCard icon={Plane} title="Otel, uçuş və transfer" hint="Könüllüdür, amma müştəri qərarına kömək edir." state={base.hotelName || base.flightInfo ? 'done' : 'optional'} onEdit={open_('offer')} readOnly={locked}>
              {base.hotelName || base.flightInfo || base.transferIncluded ? (
                <ul className="flex flex-col gap-2 text-sm">
                  {base.hotelName && <li className="flex items-center gap-2 text-fg"><BedDouble size={16} className="shrink-0 text-muted" aria-hidden="true" /><span className="truncate">{base.hotelName}</span>{base.hotelStars ? <span className="num inline-flex items-center gap-0.5 text-fg-2"><Star size={13} className="fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />{base.hotelStars}</span> : null}{meal && <span className="text-fg-2">{meal}</span>}</li>}
                  {base.flightInfo && <li className="flex items-center gap-2 text-fg"><Plane size={16} className="shrink-0 text-muted" aria-hidden="true" /><span className="truncate">{base.flightInfo.split('\n')[0]}</span></li>}
                  {base.transferIncluded && <li className="flex items-center gap-2 text-fg"><Check size={16} className="shrink-0 text-success" aria-hidden="true" />Transfer daxildir</li>}
                </ul>
              ) : <Muted>Əlavə edilməyib.</Muted>}
            </SectionCard>
            <SectionCard icon={FileText} title="Şərtlər və qaydalar" hint="Ödəniş və ləğv şərtləri." state={termsOk ? 'done' : 'todo'} onEdit={open_('terms')} readOnly={locked}>
              <dl className="grid gap-3 text-sm">
                <div><dt className="type-label mb-0.5 text-fg-2">Ödəniş</dt><dd>{clamp(base.paymentTerms)}</dd></div>
                <div><dt className="type-label mb-0.5 text-fg-2">Ləğv</dt><dd>{clamp(base.cancellationTerms)}</dd></div>
              </dl>
            </SectionCard>
          </div>

          <div className="flex min-w-0 flex-col gap-6">
            <SectionCard icon={Tag} title="Təsvir və daxil olanlar" hint="Müştəri elan səhifəsində bunu oxuyur." state={descOk ? 'done' : 'todo'} onEdit={open_('description')} readOnly={locked}>
              {clamp(base.summary || base.description)}
              {(lines(incl.included).length > 0 || lines(incl.excluded).length > 0) && (
                <div className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
                  {([['included', Check, 'text-success'], ['excluded', X, 'text-danger']] as const).map(([k, Icon, tone]) => (
                    <ul key={k} className="flex flex-col gap-1.5 text-sm text-fg">
                      {lines(incl[k]).slice(0, 4).map((x, i) => <li key={i} className="flex items-start gap-2"><Icon size={15} className={`mt-0.5 shrink-0 ${tone}`} aria-label={k === 'included' ? 'Daxildir' : 'Daxil deyil'} /><span className="min-w-0 break-words">{x}</span></li>)}
                      {lines(incl[k]).length > 4 && <li className="text-fg-2">+{lines(incl[k]).length - 4} bənd</li>}
                    </ul>
                  ))}
                </div>
              )}
            </SectionCard>
            <SectionCard icon={CalendarDays} title="Tarix və qiymətlər" hint="Yola düşmə tarixləri, yer sayı və qiymət." state={departureOk ? 'done' : 'todo'} onEdit={open_('pricing')} readOnly={locked}>
              {tour.minPrice !== null ? (
                <div className="mb-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="type-p-title num text-primary">{formatMoney(tour.minPrice, base.currency)}</span>
                  <span className="text-sm text-fg-2">ən aşağı, {priceCaption}</span>
                  {base.discountPercent ? <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-xs font-bold text-[#B91C1C]">-{base.discountPercent}%</span> : null}
                </div>
              ) : <Muted>Qiymət təyin edilməyib.</Muted>}
              {next ? (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 rounded-control bg-page-alt px-3 py-2 font-medium text-fg"><CalendarDays size={16} className="text-muted" aria-hidden="true" />{formatDate(next.departureDate)}{next.returnDate ? ` – ${formatDate(next.returnDate)}` : ''}</span>
                  <span className="rounded-full bg-[#DCFCE7] px-2.5 py-1 text-xs font-semibold text-[#15803D]">{next.available} yer mövcuddur</span>
                  {upcoming.length > 1 && <span className="text-fg-2">+{upcoming.length - 1} tarix</span>}
                </div>
              ) : <p className="flex items-center gap-2 text-sm text-fg-2"><Clock size={16} className="text-muted" aria-hidden="true" />Gələcək tarix əlavə edilməyib.</p>}
              {tour.rooms.length > 0 && <p className="mt-3 flex items-center gap-2 text-sm text-fg-2"><BedDouble size={16} className="text-muted" aria-hidden="true" />Otaq növləri: {tour.rooms.length}</p>}
            </SectionCard>
            <SectionCard icon={ImageIcon} title="Şəkillər və media" hint="İlk şəkil əsas şəkildir." state={photosOk ? 'done' : 'todo'} onEdit={open_('photos')} readOnly={locked}>
              {tour.media.length === 0 ? <Muted>Şəkil yüklənməyib.</Muted> : (
                <div className="grid grid-cols-4 gap-2">
                  {tour.media.slice(0, tour.media.length > 4 ? 3 : 4).map((m, i) => (
                    <div key={m.id} className="relative aspect-square overflow-hidden rounded-control bg-page-alt">
                      <img src={fileUrl(m.fileId)!} alt={m.alt ?? ''} className="size-full object-cover" />
                      {i === 0 && <span className="absolute left-1 top-1 rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-fg shadow-sm">Əsas</span>}
                    </div>
                  ))}
                  {tour.media.length > 4 && <div className="num flex aspect-square items-center justify-center rounded-control bg-page-alt text-sm font-bold text-fg-2">+{tour.media.length - 3}</div>}
                </div>
              )}
              <p className="type-caption mt-3 text-muted">{tour.media.length} / 20 şəkil</p>
            </SectionCard>
          </div>
        </div>

        <aside className="flex min-w-0 flex-col gap-6">
          <Card padded={false} className="overflow-hidden">
            <div className="px-5 pt-5"><h2 className="type-p-section text-fg">Müştəri görünüşü</h2><p className="type-p-body text-fg-2">Elan axtarışda bu cür görünəcək.</p></div>
            <div className="p-5">
              <div className="mb-4 aspect-[16/10] overflow-hidden rounded-card bg-page-alt">
                {cover ? <img src={cover} alt="Elanın əsas şəkli" className="size-full object-cover" /> : <div className="flex size-full flex-col items-center justify-center gap-2 text-muted"><ImageIcon size={32} aria-hidden="true" /><span className="text-sm">Şəkil əlavə edilməyib</span></div>}
              </div>
              <h3 className="type-p-card text-fg">{base.title || 'Xidmətin adı'}</h3>
              <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-fg-2">
                {place && <span className="inline-flex items-center gap-1.5"><MapPin size={15} aria-hidden="true" />{place}</span>}
                {duration && <span className="inline-flex items-center gap-1.5"><CalendarDays size={15} aria-hidden="true" />{duration}</span>}
              </p>
              {tour.minPrice !== null && (
                <p className="mt-3 flex flex-wrap items-baseline gap-2"><span className="type-p-title num text-primary">{formatMoney(tour.minPrice, base.currency)}</span><span className="text-sm text-fg-2">{priceCaption}</span>{base.discountPercent ? <span className="rounded-full bg-[#FEE2E2] px-2 py-0.5 text-xs font-bold text-[#B91C1C]">-{base.discountPercent}%</span> : null}</p>
              )}
            </div>
          </Card>

          <Card>
            <div className="mb-4 flex items-center justify-between gap-3"><h2 className="type-p-section text-fg">Yayımlama hazırlığı</h2><span className="num text-sm font-bold text-primary">{doneCount}/{checks.length}</span></div>
            <ul className="flex flex-col gap-3">
              {checks.map((c) => (
                <li key={c.label}>
                  <button type="button" onClick={open_(c.s)} className="flex w-full items-start gap-3 text-left text-sm">
                    {c.ok ? <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-white" aria-label="Tamamdır"><Check size={12} strokeWidth={3} /></span> : <span className="mt-px size-5 shrink-0 rounded-full border border-line-input bg-white" role="img" aria-label="Çatışmır" />}
                    <span className={c.ok ? 'text-fg-2' : 'font-medium text-fg hover:underline'}>{c.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>

      <Drawer open={section !== null} onClose={requestClose} title={section ? TITLES[section] : ''} width={section ? WIDTH[section] : 640} footer={footer}>
        <fieldset disabled={locked} className="m-0 min-w-0 border-0 p-0">
          {section === 'basic' && <StepBasic {...stepProps} />}
          {section === 'description' && <StepDescription {...stepProps} incl={incl} setIncl={setIncl} />}
          {section === 'program' && <StepProgram days={days} setDays={setDays} optional={isExcursion} />}
          {section === 'pricing' && <StepPricing {...stepProps} tour={tour} onTour={apply} locked={locked} />}
          {section === 'offer' && <StepOffer {...stepProps} />}
          {section === 'photos' && <StepPhotos tour={tour} onTour={apply} locked={locked} />}
          {section === 'terms' && <StepTerms {...stepProps} />}
        </fieldset>
      </Drawer>

      <ConfirmDialog open={confirm === 'live'} onClose={() => setConfirm(null)} onConfirm={() => { setConfirm(null); void saveSection(); }} title="Dəyişiklikləri saxla" description="Əsas məlumat (ad, təsvir, istiqamət, otel, proqram, şərtlər) dəyişdirilibsə elan moderator təsdiqləyənə qədər axtarışdan çıxacaq." confirmLabel="Saxla" />
      <ConfirmDialog open={confirm === 'discard'} onClose={() => setConfirm(null)} onConfirm={discard} destructive title="Dəyişikliklər saxlanılmayıb" description="Bağlasanız, etdiyiniz dəyişikliklər itəcək." confirmLabel="Bağla" cancelLabel="Redaktəyə qayıt" />
      <ConfirmDialog open={confirm === 'archive' || confirm === 'pause'} onClose={() => setConfirm(null)} destructive={confirm === 'archive'} title={confirm === 'archive' ? 'Xidməti arxivlə' : 'Xidməti dayandır'} description={confirm === 'archive' ? 'Xidmət axtarışdan çıxarılacaq. Aktiv rezervasiyası olan xidmət arxivlənmir.' : 'Xidmət axtarışdan müvəqqəti çıxarılacaq, istədiyiniz vaxt davam etdirə bilərsiniz.'} confirmLabel={confirm === 'archive' ? 'Arxivlə' : 'Dayandır'} loading={act.isPending} onConfirm={() => (confirm === 'archive' || confirm === 'pause') && act.mutate(confirm)} />
      <ConfirmDialog open={blocker.state === 'blocked'} onClose={() => blocker.reset?.()} onConfirm={() => blocker.proceed?.()} destructive title="Səhifədən çıxmaq istəyirsiniz?" description="Saxlanılmamış dəyişikliklər var. Çıxsanız itə bilər." confirmLabel="Çıx" cancelLabel="Qal" />
    </div>
  );
}

export function ServiceEditorPage() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['tour', id], queryFn: () => api.get<TourEditor>(`${B}/tours/${id}`), staleTime: 0, gcTime: 0 });
  if (q.isLoading) return <div className="mx-auto max-w-[1280px]"><Skeleton className="mb-6 h-14 w-1/2" /><div className="grid gap-6 xl:grid-cols-[1fr_360px]"><Skeleton className="h-[520px] w-full" /><Skeleton className="h-[520px] w-full" /></div></div>;
  if (q.isError || !q.data) return <EmptyState kind={isApiError(q.error) && q.error.isNotFound ? 'search' : 'error'} title={isApiError(q.error) && q.error.isNotFound ? 'Xidmət tapılmadı' : undefined} description={isApiError(q.error) && q.error.isNotFound ? 'Bu xidmət silinib və ya sizin şirkətə aid deyil.' : errorMessage(q.error)} action={<Button variant="secondary" onClick={() => void q.refetch()}>Yenidən yüklə</Button>} />;
  return <Hub key={q.data.id} initial={q.data} />;
}
