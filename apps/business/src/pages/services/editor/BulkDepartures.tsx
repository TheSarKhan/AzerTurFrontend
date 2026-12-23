import { useMutation } from '@tanstack/react-query';
import { Alert, Button, DatePicker, Drawer, Field, FormStack, Input, WEEKDAYS_SHORT, formatDate, useToast } from '@aztrip/ui';
import type { BulkDepartureInput, BulkDepartureResult, TourEditor } from '@aztrip/api';
import { errorMessage } from '@aztrip/api';
import { X } from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { api, B } from '../../../lib/api';
import { fieldErrors } from '../../../lib/form';
import { PriceFields, toRows, toPrices, type Prices } from './PriceFields';

const DAY_MS = 86_400_000;
const MAX_DATES = 200;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const utc = (d: string) => Date.parse(`${d}T00:00:00Z`);
/** Monday = 0 ... Sunday = 6. */
const weekday = (d: string) => (new Date(utc(d)).getUTCDay() + 6) % 7;
const PRESETS: [string, number[]][] = [['Hər gün', [0, 1, 2, 3, 4, 5, 6]], ['İş günləri', [0, 1, 2, 3, 4]], ['Həftəsonu', [5, 6]]];

/** Many dates at once: pick a period and the weekdays, tick off any you do not want, set capacity and prices once. */
export function BulkDeparturesDrawer({ tour, onClose, onSaved }: { tour: TourEditor; onClose: () => void; onSaved: (t: TourEditor) => void }) {
  const toast = useToast();
  const today = new Date().toISOString().slice(0, 10);
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [days, setDays] = useState<Set<number>>(new Set());
  const [skip, setSkip] = useState<Set<string>>(new Set());
  const [capacity, setCapacity] = useState('20');
  const [returnAfter, setReturnAfter] = useState(String(Math.max(0, (tour.base.durationDays ?? 1) - 1)));
  const [note, setNote] = useState('');
  const [prices, setPrices] = useState<Prices>(() => toPrices([], tour.rooms));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const perPackage = tour.base.priceMode === 'PER_PACKAGE';
  const have = useMemo(() => new Set(tour.departures.map((d) => d.departureDate).filter((d): d is string => d !== null)), [tour.departures]);

  const pickStart = (v: string | null) => {
    setStart(v);
    if (v && days.size === 0) setDays(new Set([weekday(v)]));
    if (v && end && end < v) setEnd(null);
    setSkip(new Set());
  };

  const generated = useMemo(() => {
    if (!start || !end || end < start) return [] as string[];
    const out: string[] = [];
    for (let t = utc(start); t <= utc(end) && out.length < MAX_DATES + 1; t += DAY_MS) {
      const d = iso(t);
      if (d >= today && days.has(weekday(d))) out.push(d);
    }
    return out;
  }, [start, end, days, today]);
  const tooMany = generated.length > MAX_DATES;
  const shown = generated.slice(0, MAX_DATES);
  const fresh = shown.filter((d) => !have.has(d));
  const chosen = fresh.filter((d) => !skip.has(d));
  const already = shown.length - fresh.length;

  const save = useMutation({
    mutationFn: () => {
      const body: BulkDepartureInput = { dates: chosen, returnAfterDays: Number(returnAfter) > 0 ? Number(returnAfter) : null, capacity: Number(capacity), note: note.trim() || null, prices: toRows(prices, perPackage) };
      return api.post<BulkDepartureResult>(`${B}/tours/${tour.id}/departures/bulk`, body);
    },
    onSuccess: (r) => {
      onSaved(r.tour);
      toast.show({ tone: 'success', title: `${r.created} tarix əlavə edildi`, description: r.skipped.length ? `${r.skipped.length} tarix artıq var idi, ötürüldü.` : undefined });
      onClose();
    },
    onError: (e) => { setErrors(fieldErrors(e)); setError(errorMessage(e)); },
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!start || !end) local.period = 'Başlanğıc və son tarixi seçin';
    else if (chosen.length === 0) local.period = 'Bu seçimlə əlavə ediləcək tarix yoxdur';
    if (tooMany) local.period = `Bir dəfəyə ən çox ${MAX_DATES} tarix əlavə etmək olar. Dövrü qısaldın.`;
    if (!/^\d+$/.test(capacity) || Number(capacity) < 1) local.capacity = 'Yer sayı müsbət tam ədəd olmalıdır';
    if (perPackage ? prices.pkg.trim() === '' : prices.adult.trim() === '') local.prices = perPackage ? 'Paket qiyməti tələb olunur' : 'Böyük üçün qiymət tələb olunur';
    setErrors(local);
    setError(null);
    if (Object.keys(local).length === 0) save.mutate();
  }

  const toggle = (i: number) => setDays((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  const maxEnd = start ? iso(utc(start) + 365 * DAY_MS) : undefined;

  return (
    <Drawer open onClose={onClose} title="Bir neçə tarix əlavə et" width={640}
      footer={<><span className="mr-auto self-center text-sm text-fg-2">{chosen.length > 0 ? <><strong className="num text-fg">{chosen.length}</strong> tarix yaradılacaq</> : 'Tarix seçilməyib'}</span><Button variant="secondary" onClick={onClose}>Ləğv et</Button><Button type="submit" form="bulk-departures" loading={save.isPending} disabled={chosen.length === 0}>Əlavə et</Button></>}>
      <form id="bulk-departures" onSubmit={submit} noValidate>
        <FormStack>
          {error && !Object.keys(errors).length && <Alert tone="danger">{error}</Alert>}
          <section className="grid gap-4">
            <h3 className="type-p-card text-fg">Dövr və günlər</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Başlanğıc" required error={errors.period}><DatePicker value={start} onChange={pickStart} min={today} label="Başlanğıc tarixi" /></Field>
              <Field label="Son tarix" required helper="Ən çox 1 il"><DatePicker value={end} onChange={(v) => { setEnd(v); setSkip(new Set()); }} min={start ?? today} max={maxEnd} label="Son tarix" /></Field>
            </div>
            <div>
              <p className="type-label mb-1.5 text-fg">Həftənin günləri</p>
              <div role="group" aria-label="Həftənin günləri" className="flex flex-wrap gap-2">
                {WEEKDAYS_SHORT.map((label, i) => (
                  <button key={label} type="button" aria-pressed={days.has(i)} onClick={() => { toggle(i); setSkip(new Set()); }} className={`min-h-10 min-w-14 rounded-control border px-3 text-sm font-semibold ${days.has(i) ? 'border-primary bg-selected text-primary' : 'border-line-input bg-white text-fg-2 hover:bg-page-alt'}`}>{label}</button>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                {PRESETS.map(([label, set]) => <button key={label} type="button" onClick={() => { setDays(new Set(set)); setSkip(new Set()); }} className="type-caption font-semibold text-primary hover:underline">{label}</button>)}
              </div>
            </div>
          </section>

          <section className="rounded-card border border-line bg-page-alt/50 p-4">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="type-p-card text-fg">Yaradılacaq tarixlər <span className="num font-normal text-muted">({chosen.length})</span></h3>
              {skip.size > 0 && <button type="button" onClick={() => setSkip(new Set())} className="type-caption font-semibold text-primary hover:underline">Hamısını bərpa et</button>}
            </div>
            {!start || !end ? <p className="type-p-body text-fg-2">Dövrü və günləri seçəndə tarixlər burada görünəcək.</p> : shown.length === 0 ? <p className="type-p-body text-fg-2">Bu dövrdə seçilən günlərə uyğun tarix yoxdur.</p> : (
              <ul className="flex max-h-52 flex-wrap gap-2 overflow-y-auto">
                {shown.map((d) => {
                  const dup = have.has(d);
                  const off = skip.has(d);
                  const label = `${formatDate(d, false)}, ${WEEKDAYS_SHORT[weekday(d)]}`;
                  return (
                    <li key={d}>
                      {dup ? <span className="inline-flex items-center rounded-full border border-line bg-white px-3 py-1 text-xs text-muted line-through" title="Bu tarix artıq var">{label}</span> : (
                        <button type="button" onClick={() => setSkip((s) => { const n = new Set(s); if (n.has(d)) n.delete(d); else n.add(d); return n; })} aria-label={off ? `${label}: bərpa et` : `${label}: çıxar`}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${off ? 'border-line bg-white text-muted line-through' : 'border-[#FED7AA] bg-selected text-primary hover:bg-[#FFEDD5]'}`}>{label}{!off && <X size={12} aria-hidden="true" />}</button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {(already > 0 || tooMany) && <p className="type-caption mt-2 text-muted">{already > 0 && `${already} tarix artıq mövcuddur və ötürüləcək. `}{tooMany && `Yalnız ilk ${MAX_DATES} tarix göstərilir, dövrü qısaldın.`}</p>}
            {!!chosen.length && <p className="type-caption mt-2 text-muted">Tarixi çıxarmaq üçün üzərinə basın.</p>}
          </section>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Yer sayı" required error={errors.capacity} helper="Hər tarix üçün"><Input type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} /></Field>
            <Field label="Qayıdış, yola düşməkdən neçə gün sonra" helper={Number(returnAfter) > 0 ? 'Hər tarix üçün qayıdış avtomatik hesablanır' : 'Boş: qayıdış tarixi göstərilmir'}><Input type="number" min={0} max={365} value={returnAfter} onChange={(e) => setReturnAfter(e.target.value)} /></Field>
          </div>
          <PriceFields tour={tour} prices={prices} setPrices={setPrices} error={errors.prices} />
          <Field label="Qeyd" helper="Müştəriyə göstərilmir"><Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} /></Field>
        </FormStack>
      </form>
    </Drawer>
  );
}
