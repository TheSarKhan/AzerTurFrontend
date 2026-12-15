import { Button, Checkbox, Field, FileDropzone, IconButton, Input, Select, Textarea, formatMoney, useToast } from '@aztrip/ui';
import type { TourBase, TourEditor, UploadedFile } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { ArrowLeft, ArrowRight, BedDouble, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api, B } from '../../../lib/api';
import { mealPlans } from '../../../lib/labels';
import { fileUrl, useCategories, useCities, useCountries, useCurrencies } from '../../../lib/reference';
import { DepartureList } from './DepartureSection';
import { HotelField } from './HotelField';
import { RoomsDialog } from './RoomsDialog';

const num = (v: string): number | null => (v.trim() === '' || Number.isNaN(Number(v)) ? null : Number(v));
const txt = (v: string): string | null => (v === '' ? null : v);

export type Day = { title: string; description: string; meals: string };
export const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);

export interface StepProps {
  base: TourBase;
  setBase: (b: TourBase) => void;
  errors: Record<string, string>;
}

/** Heading of a step: one short line saying what to do here. */
function Lead({ hint }: { title?: string; hint: string }) {
  return <p className="type-p-body mb-5 text-fg-2">{hint}</p>;
}

// 1 ------------------------------------------------------------------
export function StepBasic({ base, setBase, errors }: StepProps) {
  const cats = useCategories();
  const countries = useCountries();
  const cities = useCities(base.countryId);
  const origins = useCities(null);
  const set = <K extends keyof TourBase>(k: K, v: TourBase[K]) => setBase({ ...base, [k]: v });
  const catalog = cats.data?.filter((c) => c.mode === 'CATALOG') ?? [];
  return (
    <>
      <Lead title="Əsas məlumat" hint="Xidmətin adı, kateqoriyası və harada, nə qədər müddətə keçirildiyi." />
      <div className="grid gap-x-5 gap-y-4 md:grid-cols-6">
        <Field className="md:col-span-4" label="Ad" error={errors.title} required><Input value={base.title} maxLength={200} onChange={(e) => set('title', e.target.value)} placeholder="Məsələn, Qəbələdə təbiət və dağ mənzərələri" autoFocus /></Field>
        <Field className="md:col-span-2" label="Kateqoriya" error={errors.categoryId} required><Select value={base.categoryId} onChange={(e) => set('categoryId', e.target.value)}>{catalog.map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}</Select></Field>
        <Field className="md:col-span-2" label="Ölkə" error={errors.countryId}><Select value={base.countryId ?? ''} onChange={(e) => setBase({ ...base, countryId: txt(e.target.value), cityId: null })}><option value="">Seçin</option>{countries.data?.map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}</Select></Field>
        <Field className="md:col-span-2" label="Şəhər" error={errors.cityId}><Select value={base.cityId ?? ''} disabled={!base.countryId} onChange={(e) => set('cityId', txt(e.target.value))}><option value="">{base.countryId ? 'Seçin' : 'Əvvəlcə ölkə'}</option>{cities.data?.map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}</Select></Field>
        <Field className="md:col-span-1" label="Gün" error={errors.durationDays}><Input type="number" min={1} max={90} value={base.durationDays ?? ''} onChange={(e) => set('durationDays', num(e.target.value))} /></Field>
        <Field className="md:col-span-1" label="Gecə" error={errors.durationNights}><Input type="number" min={0} max={90} value={base.durationNights ?? ''} onChange={(e) => set('durationNights', num(e.target.value))} /></Field>
        <Field className="md:col-span-3" label="Çıxış şəhəri"><Select value={base.originCityId ?? ''} onChange={(e) => set('originCityId', txt(e.target.value))}><option value="">Seçin</option>{origins.data?.map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}</Select></Field>
        <Field className="md:col-span-3" label="Toplanma yeri"><Input value={base.departurePoint ?? ''} onChange={(e) => set('departurePoint', txt(e.target.value))} placeholder="Məsələn, 28 May metrosu" /></Field>
      </div>
    </>
  );
}

// 2 ------------------------------------------------------------------
export function StepDescription({ base, setBase, errors }: StepProps) {
  const len = (base.description ?? '').length;
  return (
    <>
      <Lead hint="Müştəri elan səhifəsində bunu oxuyacaq." />
      <div className="grid gap-4">
        <Field label="Qısa təsvir" helper={`${(base.summary ?? '').length} / 500`}><Input value={base.summary ?? ''} maxLength={500} onChange={(e) => setBase({ ...base, summary: txt(e.target.value) })} placeholder="Kartda görünən bir cümlə" /></Field>
        <Field label="Ətraflı təsvir" error={errors.description} helper={`${len} simvol${len < 50 ? ', ən azı 50 lazımdır' : ''}`}><Textarea rows={8} value={base.description ?? ''} onChange={(e) => setBase({ ...base, description: txt(e.target.value) })} /></Field>
      </div>
    </>
  );
}

export function StepInclusions({ incl, setIncl }: { incl: { included: string; excluded: string }; setIncl: (v: { included: string; excluded: string }) => void }) {
  return (
    <>
      <Lead hint="Müştəri qiymətə nələrin daxil olub-olmadığını görür. Hər sətir ayrı bənddir." />
      <div className="grid gap-4">
        <Field label="Qiymətə daxildir"><Textarea rows={7} value={incl.included} onChange={(e) => setIncl({ ...incl, included: e.target.value })} placeholder={'Otel yerləşməsi\nSəhər yeməyi\nTransfer'} /></Field>
        <Field label="Qiymətə daxil deyil"><Textarea rows={6} value={incl.excluded} onChange={(e) => setIncl({ ...incl, excluded: e.target.value })} placeholder={'Şəxsi xərclər\nSığorta'} /></Field>
      </div>
    </>
  );
}

// 3 ------------------------------------------------------------------
export function StepOffer({ base, setBase }: StepProps) {
  const set = <K extends keyof TourBase>(k: K, v: TourBase[K]) => setBase({ ...base, [k]: v });
  return (
    <>
      <Lead title="Otel, uçuş və transfer" hint="İstəyə bağlıdır, amma müştəri qərarında çox kömək edir." />
      <div className="grid gap-x-5 gap-y-4 md:grid-cols-6">
        <div className="flex flex-col gap-2 md:col-span-6">
          <span className="type-label text-fg">Otel (şəkil və xəritə ilə)</span>
          <HotelField hotelId={base.hotelId} countryId={base.countryId} cityId={base.cityId} onPick={(h) => setBase({ ...base, hotelId: h.id, hotelName: h.name, hotelStars: h.stars })} onClear={() => set('hotelId', null)} />
        </div>
        <Field className="md:col-span-3" label="Otelin adı"><Input value={base.hotelName ?? ''} onChange={(e) => set('hotelName', txt(e.target.value))} /></Field>
        <Field className="md:col-span-1" label="Ulduz"><Select value={base.hotelStars ?? ''} onChange={(e) => set('hotelStars', num(e.target.value))}><option value="">Yoxdur</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</Select></Field>
        <Field className="md:col-span-2" label="Qidalanma"><Select value={base.mealPlan ?? ''} onChange={(e) => set('mealPlan', txt(e.target.value))}><option value="">Göstərilməyib</option>{mealPlans.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></Field>
        <Field className="md:col-span-3" label="Uçuş məlumatı"><Textarea rows={3} value={base.flightInfo ?? ''} onChange={(e) => set('flightInfo', txt(e.target.value))} placeholder="Aviaşirkət, reys vaxtları" /></Field>
        <Field className="md:col-span-3" label="Baqaj"><Textarea rows={3} value={base.baggageInfo ?? ''} onChange={(e) => set('baggageInfo', txt(e.target.value))} /></Field>
        <div className="md:col-span-6"><Checkbox label="Transfer daxildir" checked={base.transferIncluded} onChange={(e) => set('transferIncluded', e.target.checked)} /></div>
        <Field className="md:col-span-6" label="Transfer məlumatı"><Input value={base.transferInfo ?? ''} onChange={(e) => set('transferInfo', txt(e.target.value))} placeholder="Hansı marşrut, harada görüşəcəksiniz" /></Field>
      </div>
    </>
  );
}

// 4 ------------------------------------------------------------------
export function StepPricing({ base, setBase, tour, onTour, locked }: StepProps & { tour: TourEditor; onTour: (t: TourEditor) => void; locked: boolean }) {
  const currencies = useCurrencies();
  const [rooms, setRooms] = useState(false);
  const pricingChanged = base.currency !== tour.base.currency || base.priceMode !== tour.base.priceMode;
  const set = <K extends keyof TourBase>(k: K, v: TourBase[K]) => setBase({ ...base, [k]: v });
  return (
    <>
      <Lead title="Qiymət və tarixlər" hint="Valyutanı seçin və yola düşmə tarixlərini qiymət və yer sayı ilə əlavə edin." />
      <div className="mb-5 grid items-end gap-x-5 gap-y-4 md:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
        <Field label="Valyuta" required><Select value={base.currency} onChange={(e) => set('currency', e.target.value)}>{(currencies.data ?? []).map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}</Select></Field>
        <Field label="Qiymət növü" helper={tour.departures.length ? 'Dəyişmək üçün əvvəlcə tarixləri silin.' : undefined}><Select value={base.priceMode ?? 'PER_PERSON'} disabled={tour.departures.length > 0} onChange={(e) => set('priceMode', e.target.value as TourBase['priceMode'])}><option value="PER_PERSON">Nəfər başına</option><option value="PER_PACKAGE">Paket</option></Select></Field>
        <Field label="Endirim" helper={tour.minPrice !== null && base.discountPercent ? `Ən aşağı qiymət: ${formatMoney(tour.minPrice, base.currency)}` : undefined}><Input type="number" min={0} max={99} value={base.discountPercent ?? 0} onChange={(e) => set('discountPercent', num(e.target.value) ?? 0)} suffix="%" /></Field>
        <Button variant="secondary" iconStart={<BedDouble size={18} />} onClick={() => setRooms(true)} disabled={locked}>Otaq növləri ({tour.rooms.length})</Button>
      </div>
      {base.priceMode !== 'PER_PACKAGE' && (
        <div className="mb-5 grid items-start gap-x-5 gap-y-4 md:grid-cols-2">
          <Field label="Uşaq qiyməti (2–11 yaş)" helper="Seçilən variantın böyük qiymətinin faizi. Boşdursa tam qiymət."><Input type="number" min={0} max={100} value={base.childPercent ?? ''} onChange={(e) => set('childPercent', num(e.target.value))} suffix="%" /></Field>
          <Field label="Körpə qiyməti (0–1 yaş)" helper="Seçilən variantın böyük qiymətinin faizi. Boşdursa pulsuz."><Input type="number" min={0} max={100} value={base.infantPercent ?? ''} onChange={(e) => set('infantPercent', num(e.target.value))} suffix="%" /></Field>
        </div>
      )}
      {pricingChanged && <p role="status" className="type-p-body mb-4 rounded-control bg-[#DBEAFE]/60 px-3 py-2.5 text-[#1E40AF]">Tarix əlavə etməzdən və ya dəyişməzdən əvvəl valyuta və qiymət növünü saxlayın.</p>}
      <DepartureList tour={tour} onChange={onTour} locked={locked || pricingChanged} />
      {rooms && <RoomsDialog tour={tour} open onClose={() => setRooms(false)} onSaved={onTour} />}
    </>
  );
}

// 5 ------------------------------------------------------------------
export function StepProgram({ days, setDays }: { days: Day[]; setDays: (d: Day[]) => void }) {
  const [sel, setSel] = useState(0);
  const idx = Math.min(sel, Math.max(days.length - 1, 0));
  const cur = days[idx];
  const patch = (p: Partial<Day>) => setDays(days.map((d, i) => (i === idx ? { ...d, ...p } : d)));
  const add = () => { setDays([...days, { title: '', description: '', meals: '' }]); setSel(days.length); };
  return (
    <>
      <Lead title="Gün-gün proqram" hint="Hər gün üçün başlıq və qısa təsvir." />
      {days.length === 0 ? (
        <div className="rounded-card border border-dashed border-line-input p-8 text-center">
          <p className="type-p-body mb-4 text-fg-2">Hələlik proqram yoxdur.</p>
          <Button iconStart={<Plus size={18} />} onClick={add}>Birinci günü əlavə et</Button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
          <div className="flex flex-col gap-1 md:border-r md:border-line md:pr-4">
            {days.map((d, i) => (
              <button key={i} type="button" onClick={() => setSel(i)} className={`flex min-h-11 items-center gap-3 rounded-item px-3 text-left text-sm font-medium ${i === idx ? 'bg-selected text-primary' : 'text-fg-2 hover:bg-page-alt'}`}>
                <span className="num flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold ring-1 ring-line">{i + 1}</span>
                <span className="truncate">{d.title || 'Başlıqsız gün'}</span>
              </button>
            ))}
            <Button variant="tertiary" size="sm" iconStart={<Plus size={16} />} onClick={add} className="mt-1 justify-start">Gün əlavə et</Button>
          </div>
          {cur && (
            <div className="grid content-start gap-4">
              <div className="flex items-center justify-between"><h3 className="type-p-card text-fg">Gün {idx + 1}</h3><Button variant="tertiary" size="sm" iconStart={<Trash2 size={16} />} onClick={() => { setDays(days.filter((_, i) => i !== idx)); setSel(Math.max(0, idx - 1)); }}>Günü sil</Button></div>
              <Field label="Başlıq" required error={!cur.title.trim() ? 'Başlıq tələb olunur' : undefined}><Input value={cur.title} onChange={(e) => patch({ title: e.target.value })} /></Field>
              <Field label="Təsvir"><Textarea rows={5} value={cur.description} onChange={(e) => patch({ description: e.target.value })} /></Field>
              <Field label="Yemək" helper="Məsələn, səhər yeməyi, nahar"><Input value={cur.meals} maxLength={60} onChange={(e) => patch({ meals: e.target.value })} /></Field>
            </div>
          )}
        </div>
      )}
    </>
  );
}

// 6 ------------------------------------------------------------------
export function StepPhotos({ tour, onTour, locked }: { tour: TourEditor; onTour: (t: TourEditor) => void; locked: boolean }) {
  const toast = useToast();
  const [busy, setBusy] = useState(0);
  const photos = tour.media;
  const put = async (list: { fileId: string; alt: string | null }[]) => {
    try { onTour(await api.put<TourEditor>(`${B}/tours/${tour.id}/media`, list)); } catch (e) { toast.show({ tone: 'danger', title: errorMessage(e) }); }
  };
  const cur = () => photos.map((m) => ({ fileId: m.fileId, alt: m.alt }));
  async function upload(files: File[]) {
    if (photos.length + files.length > 20) return toast.show({ tone: 'danger', title: 'Ən çox 20 şəkil əlavə etmək olar' });
    setBusy(files.length);
    const added: { fileId: string; alt: string | null }[] = [];
    for (const f of files) {
      try {
        const form = new FormData();
        form.append('file', f);
        form.append('purpose', 'TOUR_MEDIA');
        added.push({ fileId: (await api.upload<UploadedFile>(`${B}/files`, form)).id, alt: null });
      } catch (e) {
        toast.show({ tone: 'danger', title: `"${f.name}" yüklənmədi`, description: errorMessage(e) });
      }
    }
    setBusy(0);
    if (added.length) await put([...cur(), ...added]);
  }
  const move = (i: number, d: -1 | 1) => { const c = cur(); const j = i + d; if (j < 0 || j >= c.length) return; [c[i], c[j]] = [c[j]!, c[i]!]; void put(c); };
  return (
    <>
      <Lead title="Şəkillər" hint="İlk şəkil əsas şəkildir və kartlarda göstərilir. JPG, PNG, WebP, 10 MB-a qədər, ən çox 20 şəkil." />
      <div className="grid gap-5 md:grid-cols-[260px_minmax(0,1fr)]">
        <div>
          {!locked && <FileDropzone multiple onFiles={(f) => void upload(f)} label="Şəkil əlavə et" hint="Sürüşdürün və ya seçin" />}
          {busy > 0 && <p role="status" className="type-caption mt-2 text-muted">{busy} şəkil yüklənir…</p>}
          <p className="type-caption mt-3 text-muted">{photos.length} / 20 şəkil</p>
        </div>
        {photos.length === 0 ? <div className="flex items-center justify-center rounded-card border border-dashed border-line-input p-8 text-fg-2">Hələlik şəkil yoxdur</div> : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((p, i) => (
              <li key={p.id} className="overflow-hidden rounded-card border border-line">
                <div className="relative aspect-[4/3] bg-page-alt">
                  <img src={fileUrl(p.fileId)!} alt={p.alt ?? ''} className="size-full object-cover" />
                  {i === 0 && <span className="absolute left-2 top-2 rounded-item bg-white px-2 py-0.5 text-xs font-semibold text-fg shadow-sm">Əsas</span>}
                </div>
                {!locked && <div className="flex justify-end gap-0.5 p-1"><IconButton label="Sola apar" disabled={i === 0} onClick={() => move(i, -1)}><ArrowLeft size={16} /></IconButton><IconButton label="Sağa apar" disabled={i === photos.length - 1} onClick={() => move(i, 1)}><ArrowRight size={16} /></IconButton><IconButton label="Şəkli sil" onClick={() => void put(cur().filter((_, j) => j !== i))}><Trash2 size={16} /></IconButton></div>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

// 7 ------------------------------------------------------------------
export function StepTerms({ base, setBase, errors }: StepProps) {
  const set = <K extends keyof TourBase>(k: K, v: TourBase[K]) => setBase({ ...base, [k]: v });
  return (
    <>
      <Lead hint="Müştəri rezervasiyadan əvvəl bu şərtlərlə tanış olur." />
      <div className="grid gap-4">
        <Field label="Ödəniş şərtləri" error={errors.paymentTerms} required helper="Ödəniş birbaşa şirkətə edilir"><Textarea rows={5} value={base.paymentTerms ?? ''} onChange={(e) => set('paymentTerms', txt(e.target.value))} /></Field>
        <Field label="Ləğv şərtləri" error={errors.cancellationTerms} required><Textarea rows={5} value={base.cancellationTerms ?? ''} onChange={(e) => set('cancellationTerms', txt(e.target.value))} /></Field>
      </div>
    </>
  );
}
