import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Breadcrumbs, Button, Card, ConfirmDialog, Drawer, EmptyState, IconButton, Menu, Skeleton, formatDate, formatMoney, useToast, type MenuItem } from '@aztrip/ui';
import type { TourBase, TourEditor } from '@aztrip/api';
import { errorMessage, isApiError } from '@aztrip/api';
import { Archive, ArchiveRestore, ArrowLeft, BedDouble, CalendarDays, Check, ChevronLeft, ChevronRight, CircleCheck, Copy, Eye, FileText, Image as ImageIcon, Info, ListChecks, MapPin, MoreHorizontal, Pause, Pencil, Play, Plane, Route, Send, Tag, Undo2, type LucideIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useBlocker, useNavigate, useParams, useSearchParams, type BlockerFunction } from 'react-router';
import { StatusPill } from '../../components/StatusPill';
import { useAuth } from '../../auth/AuthProvider';
import { api, B } from '../../lib/api';
import { mealPlans, tourStatus } from '../../lib/labels';
import { fileUrl, useCategories, useCities, useCountries } from '../../lib/reference';
import { RoomsDialog } from './editor/RoomsDialog';
import { StepBasic, StepDescription, StepInclusions, StepOffer, StepPhotos, StepPricing, StepProgram, StepTerms, lines, type Day } from './editor/Steps';

const LIVE = ['PUBLISHED', 'SOLD_OUT'];
const SUBMITTABLE = ['DRAFT', 'REVISION_REQUIRED', 'REJECTED', 'PAUSED', 'EXPIRED'];

type Section = 'basic' | 'description' | 'program' | 'offer' | 'pricing' | 'rooms' | 'inclusions' | 'photos' | 'terms';
const SECTIONS: Section[] = ['basic', 'description', 'program', 'offer', 'pricing', 'rooms', 'inclusions', 'photos', 'terms'];
const TITLES: Record<Section, string> = { basic: 'Əsas məlumat', description: 'Təsvir', program: 'Proqram', offer: 'Otel, uçuş və transfer', pricing: 'Qiymət və tarixlər', rooms: 'Otaq növləri', inclusions: 'Daxil olan xidmətlər', photos: 'Şəkillər', terms: 'Şərtlər və göndərmə' };
const WIDTH: Record<Section, number> = { basic: 640, description: 640, program: 760, offer: 640, pricing: 900, rooms: 640, inclusions: 560, photos: 900, terms: 640 };

const toDays = (t: TourEditor): Day[] => t.itinerary.map((d) => ({ title: d.title, description: d.description ?? '', meals: d.meals ?? '' }));
const toIncl = (t: TourEditor) => ({ included: t.included.join('\n'), excluded: t.excluded.join('\n') });

/** Summary facts separated by thin vertical rules. */
function Facts({ items }: { items: ReactNode[] }) {
  const shown = items.filter(Boolean);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-fg-2">
      {shown.map((x, i) => (
        <span key={i} className="flex min-w-0 items-center gap-3">
          {i > 0 && <span className="h-4 w-px shrink-0 bg-line-input" aria-hidden="true" />}
          <span className="min-w-0 truncate">{x}</span>
        </span>
      ))}
    </div>
  );
}

const Empty = ({ optional }: { optional?: boolean }) => (optional ? <span className="text-fg-2">Əlavə edilməyib</span> : <StatusPill tone="warning" size="sm">Doldurulmayıb</StatusPill>);

function Row({ icon: Icon, title, hint, done, onEdit, readOnly, children }: { icon: LucideIcon; title: string; hint: string; done: boolean; onEdit: () => void; readOnly: boolean; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-4 py-4 md:grid-cols-[44px_minmax(170px,1fr)_minmax(0,1.5fr)_auto] md:px-5">
      <span className="flex size-11 items-center justify-center rounded-control bg-[#FFEDD5] text-[#C2410C] [&>svg]:size-5" aria-hidden="true"><Icon /></span>
      <div className="min-w-0">
        <h2 className="type-p-card flex items-center gap-2 text-fg"><span>{title}</span>{done && <CircleCheck size={17} className="shrink-0 text-success" aria-label="Tamamdır" />}</h2>
        <p className="type-p-body text-fg-2">{hint}</p>
      </div>
      <div className="col-span-3 row-start-2 min-w-0 text-sm md:col-span-1 md:row-start-auto">{children}</div>
      <Button size="sm" variant="secondary" iconStart={readOnly ? <Eye size={14} /> : <Pencil size={14} />} onClick={onEdit} className="max-md:col-start-3 max-md:row-start-1" aria-label={`${title}: ${readOnly ? 'bax' : 'redaktə et'}`}>{readOnly ? 'Bax' : 'Redaktə et'}</Button>
    </li>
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
  const [slide, setSlide] = useState(0);

  // ---- summaries ----
  const catName = cats.data?.find((c) => c.id === base.categoryId)?.nameAz;
  const countryName = countries.data?.find((c) => c.id === base.countryId)?.nameAz;
  const cityName = cities.data?.find((c) => c.id === base.cityId)?.nameAz;
  const place = [cityName, countryName].filter(Boolean).join(', ');
  const duration = base.durationDays ? `${base.durationDays} gün${base.durationNights !== null ? ` / ${base.durationNights} gecə` : ''}` : null;
  const next = upcoming[0];
  const mealName = mealPlans.find(([v]) => v === base.mealPlan)?.[1];
  const priceCaption = base.priceMode === 'PER_PACKAGE' ? 'paket üçün' : 'nəfər başına';
  const included = lines(incl.included);
  const excluded = lines(incl.excluded);
  const photos = tour.media;
  const slideIdx = Math.min(slide, Math.max(photos.length - 1, 0));
  const slideSrc = fileUrl(photos[slideIdx]?.fileId ?? tour.coverFileId);
  const shortText = base.summary || base.description;
  const marketplace = (import.meta.env.VITE_MARKETPLACE_URL as string | undefined) ?? 'https://aztrip.online';
  const edit = (s: Section) => () => open(s);
  const footer = section && section !== 'rooms' && !locked && section !== 'photos'
    ? <><Button variant="secondary" onClick={requestClose}>Ləğv et</Button><Button loading={saving} disabled={!dirty} onClick={() => (live ? setConfirm('live') : void saveSection())}>Saxla</Button></>
    : undefined;

  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <Breadcrumbs className="mb-3" items={[{ label: 'Xidmətlər', to: '/services' }, { label: 'Xidmət redaktoru' }]} />
      <header className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link to="/services" aria-label="Xidmətlərə qayıt" className="flex size-11 shrink-0 items-center justify-center rounded-control border border-line-input bg-white text-fg-2 hover:bg-page-alt"><ArrowLeft size={18} /></Link>
        <div className="min-w-0 flex-1 basis-72">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="type-p-title truncate text-fg">{base.title || 'Yeni xidmət'}</h1>
            <StatusPill tone={st?.tone}>{st?.label ?? tour.status}</StatusPill>
          </div>
          <p className="type-p-body mt-0.5 flex flex-wrap items-center gap-x-3 text-fg-2"><span>Yenilənib: {formatDate(tour.updatedAt)}</span>{tour.publishedAt && <><span className="h-4 w-px bg-line-input" aria-hidden="true" /><span>Yayımlanıb: {formatDate(tour.publishedAt)}</span></>}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="w-52" role="group" aria-label="Tamamlanma səviyyəsi">
            <div className="mb-1.5 flex items-baseline justify-between text-sm"><span className="font-medium text-fg">Tamamlanma</span><span className="num font-bold text-fg">{percent}%</span></div>
            <div className="h-2 overflow-hidden rounded-full bg-line" aria-hidden="true"><div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${percent}%` }} /></div>
            <p className="type-caption mt-1 text-muted">{doneCount}/{checks.length} məcburi bölmə</p>
          </div>
          {live && <Button variant="secondary" size="lg" iconStart={<Eye size={18} />} onClick={() => window.open(`${marketplace}/tours/${tour.slug}`, '_blank', 'noopener')}>Ön baxış</Button>}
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

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Card padded={false}>
          <ul className="divide-y divide-line">
            <Row icon={Info} title="Əsas məlumat" hint="Xidmətin adı, kateqoriyası və istiqaməti." done={basicOk} onEdit={edit('basic')} readOnly={locked}>
              {base.title.trim() ? <Facts items={[<span key="t" className="font-medium text-fg">{base.title}</span>, catName, place, duration]} /> : <Empty />}
            </Row>
            <Row icon={Tag} title="Təsvir" hint="Müştəri elan səhifəsində bunu oxuyur." done={descOk} onEdit={edit('description')} readOnly={locked}>
              {shortText ? <p className="line-clamp-2 text-fg-2">{shortText}</p> : <Empty />}
            </Row>
            <Row icon={Route} title="Proqram" hint="Gün-gün səyahət planı." done={days.length > 0} onEdit={edit('program')} readOnly={locked}>
              {days.length > 0 ? <Facts items={[`${days.length} gün`, ...days.slice(0, 2).map((d) => d.title || 'Başlıqsız'), days.length > 2 ? `+${days.length - 2}` : null]} /> : <Empty optional={isExcursion} />}
            </Row>
            <Row icon={Plane} title="Otel, uçuş və transfer" hint="Könüllü, amma müştəri qərarına kömək edir." done={Boolean(base.hotelName || base.flightInfo)} onEdit={edit('offer')} readOnly={locked}>
              {base.hotelName || base.flightInfo || base.transferIncluded ? <Facts items={[base.hotelName ? `Otel: ${base.hotelName}${base.hotelStars ? `, ${base.hotelStars} ulduz` : ''}` : null, mealName, base.flightInfo ? `Uçuş: ${base.flightInfo.split('\n')[0]}` : null, base.transferIncluded ? 'Transfer daxildir' : null]} /> : <Empty optional />}
            </Row>
            <Row icon={CalendarDays} title="Qiymət və tarixlər" hint="Valyuta, qiymət, endirim və yola düşmə tarixləri." done={departureOk} onEdit={edit('pricing')} readOnly={locked}>
              {departureOk || tour.departures.length > 0 ? <Facts items={[base.currency, base.priceMode === 'PER_PACKAGE' ? 'Paket' : 'Nəfər başına', `Endirim: ${base.discountPercent ?? 0}%`, next ? `${formatDate(next.departureDate)}${upcoming.length > 1 ? `, +${upcoming.length - 1} tarix` : ''}` : 'Gələcək tarix yoxdur']} /> : <Empty />}
            </Row>
            <Row icon={BedDouble} title="Otaq növləri" hint="Otel otaq tipləri, əgər varsa." done={tour.rooms.length > 0} onEdit={edit('rooms')} readOnly={locked}>
              {tour.rooms.length > 0 ? <Facts items={[`${tour.rooms.length} otaq növü`, ...tour.rooms.slice(0, 2).map((r) => r.name)]} /> : <Empty optional />}
            </Row>
            <Row icon={ListChecks} title="Daxil olan xidmətlər" hint="Qiymətə daxil olan və olmayanlar." done={included.length + excluded.length > 0} onEdit={edit('inclusions')} readOnly={locked}>
              {included.length + excluded.length > 0 ? <Facts items={[`${included.length} daxildir`, `${excluded.length} daxil deyil`]} /> : <Empty optional />}
            </Row>
            <Row icon={ImageIcon} title="Şəkillər" hint="İlk şəkil əsas şəkildir." done={photosOk} onEdit={edit('photos')} readOnly={locked}>
              {photos.length > 0 ? (
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">{photos.slice(0, 4).map((m) => <img key={m.id} src={fileUrl(m.fileId)!} alt="" className="size-10 rounded-item object-cover ring-2 ring-white" />)}</div>
                  <span className="text-fg-2">{photos.length} şəkil yüklənib</span>
                </div>
              ) : <Empty />}
            </Row>
            <Row icon={FileText} title="Şərtlər və göndərmə" hint="Ödəniş və ləğv şərtləri." done={termsOk} onEdit={edit('terms')} readOnly={locked}>
              {termsOk ? <span className="text-fg-2">Ödəniş və ləğv şərtləri əlavə olunub</span> : base.paymentTerms || base.cancellationTerms ? <span className="text-fg-2">{base.paymentTerms ? 'Ləğv' : 'Ödəniş'} şərtləri çatışmır</span> : <Empty />}
            </Row>
          </ul>
        </Card>

        <aside className="flex min-w-0 flex-col gap-6">
          <Card padded={false} className="overflow-hidden">
            <div className="flex items-start justify-between gap-3 px-5 pt-5"><div><h2 className="type-p-section text-fg">Elan önizləməsi</h2><p className="type-p-body text-fg-2">Elan axtarışda bu cür görünəcək.</p></div></div>
            <div className="p-5">
              <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-card bg-page-alt">
                {slideSrc ? <img src={slideSrc} alt="Elanın şəkli" className="size-full object-cover" /> : <div className="flex size-full flex-col items-center justify-center gap-2 text-muted"><ImageIcon size={32} aria-hidden="true" /><span className="text-sm">Şəkil əlavə edilməyib</span></div>}
                {photos.length > 1 && (
                  <>
                    <button type="button" aria-label="Əvvəlki şəkil" onClick={() => setSlide((slideIdx - 1 + photos.length) % photos.length)} className="absolute left-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-fg shadow-sm hover:bg-white"><ChevronLeft size={18} /></button>
                    <button type="button" aria-label="Növbəti şəkil" onClick={() => setSlide((slideIdx + 1) % photos.length)} className="absolute right-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-fg shadow-sm hover:bg-white"><ChevronRight size={18} /></button>
                    <span className="num absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-0.5 text-xs font-semibold text-white">{slideIdx + 1}/{photos.length}</span>
                  </>
                )}
              </div>
              <div className="flex items-start justify-between gap-3">
                <h3 className="type-p-section min-w-0 break-words text-fg">{base.title || 'Xidmətin adı'}</h3>
                {catName && <span className="shrink-0 rounded-full border border-[#FED7AA] bg-selected px-2.5 py-1 text-xs font-semibold text-primary">{catName}</span>}
              </div>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-fg-2">
                {place && <span className="inline-flex items-center gap-1.5"><MapPin size={15} aria-hidden="true" />{place}</span>}
                {duration && <span className="inline-flex items-center gap-1.5"><CalendarDays size={15} aria-hidden="true" />{duration}</span>}
              </p>
              {tour.minPrice !== null && (
                <div className="mt-4 flex items-end justify-between gap-3 border-t border-line pt-4">
                  <div><p className="type-caption text-muted">{priceCaption.charAt(0).toUpperCase() + priceCaption.slice(1)}</p><p className="type-p-title num text-primary">{formatMoney(tour.minPrice, base.currency)}</p></div>
                  {base.discountPercent ? <span className="rounded-full bg-[#FEE2E2] px-2.5 py-1 text-xs font-bold text-[#B91C1C]">-{base.discountPercent}%</span> : null}
                </div>
              )}
              {shortText && <div className="mt-4 border-t border-line pt-4"><h4 className="type-label mb-1 text-fg">Qısa təsvir</h4><p className="type-p-body line-clamp-4 text-fg-2">{shortText}</p></div>}
              {included.length > 0 && (
                <div className="mt-4 border-t border-line pt-4">
                  <h4 className="type-label mb-2 text-fg">Paketə daxildir</h4>
                  <ul className="flex flex-col gap-1.5 text-sm text-fg">
                    {included.slice(0, 4).map((x, i) => <li key={i} className="flex items-start gap-2"><Check size={15} className="mt-0.5 shrink-0 text-success" aria-hidden="true" /><span className="min-w-0 break-words">{x}</span></li>)}
                    {included.length > 4 && <li className="pl-6 text-fg-2">+{included.length - 4} bənd</li>}
                  </ul>
                </div>
              )}
              {days.length > 0 && (
                <div className="mt-4 border-t border-line pt-4">
                  <h4 className="type-label mb-2 text-fg">Proqram (qısa)</h4>
                  <table className="w-full text-sm"><tbody>
                    {days.slice(0, 3).map((d, i) => <tr key={i} className="border-b border-line last:border-0"><th scope="row" className="w-20 py-2 pr-3 text-left font-semibold text-fg">{i + 1}-ci gün</th><td className="py-2 text-fg-2">{d.title || 'Başlıqsız'}</td></tr>)}
                  </tbody></table>
                  {days.length > 3 && <p className="type-caption mt-1 text-muted">+{days.length - 3} gün</p>}
                </div>
              )}
            </div>
          </Card>

          <Card>
            <div className="mb-4 flex items-center justify-between gap-3"><h2 className="type-p-section text-fg">Yayımlama hazırlığı</h2><span className="num text-sm font-bold text-primary">{doneCount}/{checks.length}</span></div>
            <ul className="flex flex-col gap-3">
              {checks.map((c) => (
                <li key={c.label}>
                  <button type="button" onClick={edit(c.s)} className="flex w-full items-start gap-3 text-left text-sm">
                    {c.ok ? <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-white" aria-label="Tamamdır"><Check size={12} strokeWidth={3} /></span> : <span className="mt-px size-5 shrink-0 rounded-full border border-line-input bg-white" role="img" aria-label="Çatışmır" />}
                    <span className={c.ok ? 'text-fg-2' : 'font-medium text-fg hover:underline'}>{c.label}</span>
                  </button>
                </li>
              ))}
            </ul>
            {!ready && submittable && <p className="type-p-body mt-4 rounded-control bg-[#DBEAFE]/60 px-3 py-2.5 text-[#1E40AF]">Moderasiyaya göndərmək üçün bütün məcburi bölmələri tamamlayın.</p>}
          </Card>
        </aside>
      </div>

      <Drawer open={section !== null && section !== 'rooms'} onClose={requestClose} title={section ? TITLES[section] : ''} width={section ? WIDTH[section] : 640} footer={footer}>
        <fieldset disabled={locked} className="m-0 min-w-0 border-0 p-0">
          {section === 'basic' && <StepBasic {...stepProps} />}
          {section === 'description' && <StepDescription {...stepProps} />}
          {section === 'program' && <StepProgram days={days} setDays={setDays} optional={isExcursion} />}
          {section === 'offer' && <StepOffer {...stepProps} />}
          {section === 'pricing' && <StepPricing {...stepProps} tour={tour} onTour={apply} locked={locked} />}
          {section === 'inclusions' && <StepInclusions incl={incl} setIncl={setIncl} />}
          {section === 'photos' && <StepPhotos tour={tour} onTour={apply} locked={locked} />}
          {section === 'terms' && <StepTerms {...stepProps} />}
        </fieldset>
      </Drawer>
      {section === 'rooms' && <RoomsDialog tour={tour} open onClose={closeNow} onSaved={apply} />}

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
