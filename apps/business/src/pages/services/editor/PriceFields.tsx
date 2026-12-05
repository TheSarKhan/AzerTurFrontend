import { Field, Input } from '@aztrip/ui';
import type { PriceRow, RoomView, TourEditor } from '@aztrip/api';

export type Prices = { adult: string; child: string; infant: string; pkg: string; rooms: Record<string, { adult: string; child: string }> };

const amount = (rows: PriceRow[], type: PriceRow['passengerType'], room: string | null) => {
  const v = rows.find((r) => r.passengerType === type && (r.roomOptionId ?? null) === room)?.amount;
  return v === undefined ? '' : String(v);
};

export function toPrices(rows: PriceRow[], rooms: RoomView[]): Prices {
  return {
    adult: amount(rows, 'ADULT', null), child: amount(rows, 'CHILD', null), infant: amount(rows, 'INFANT', null), pkg: amount(rows, 'PACKAGE', null),
    rooms: Object.fromEntries(rooms.map((r) => [r.id, { adult: amount(rows, 'ADULT', r.id), child: amount(rows, 'CHILD', r.id) }])),
  };
}

export function toRows(p: Prices, perPackage: boolean): PriceRow[] {
  const rows: PriceRow[] = [];
  const add = (type: PriceRow['passengerType'], room: string | null, v: string) => {
    if (v.trim() !== '' && !Number.isNaN(Number(v))) rows.push({ roomOptionId: room, passengerType: type, amount: Number(v) });
  };
  if (perPackage) add('PACKAGE', null, p.pkg);
  else {
    add('ADULT', null, p.adult); add('CHILD', null, p.child); add('INFANT', null, p.infant);
    for (const [id, v] of Object.entries(p.rooms)) { add('ADULT', id, v.adult); add('CHILD', id, v.child); }
  }
  return rows;
}

/** The price grid shared by the single-date drawer and the bulk drawer. */
export function PriceFields({ tour, prices, setPrices, error }: { tour: TourEditor; prices: Prices; setPrices: (p: Prices) => void; error?: string }) {
  const perPackage = tour.base.priceMode === 'PER_PACKAGE';
  const cur = tour.base.currency;
  const money = (k: keyof Omit<Prices, 'rooms'>, label: string, required?: boolean) => (
    <Field label={`${label}, ${cur}`} required={required}><Input type="number" min={0} step="0.01" inputMode="decimal" value={prices[k]} onChange={(e) => setPrices({ ...prices, [k]: e.target.value })} /></Field>
  );

  return (
    <div className="border-t border-line pt-5">
            <h3 className="type-p-card mb-1 text-fg">Qiymətlər</h3>
            <p className="type-p-body mb-4 text-fg-2">{perPackage ? 'Paket qiyməti seçilmiş otaq növü üçün də eyni olur.' : 'Böyük qiyməti məcburidir. Boş buraxılan uşaq qiyməti əlavə edilmir, körpə qiyməti boşdursa pulsuz sayılır.'}</p>
            {error && <p role="alert" className="type-caption mb-3 text-danger">{error}</p>}
            <div className="grid gap-5 sm:grid-cols-3">
              {perPackage ? money('pkg', 'Paket', true) : <>{money('adult', 'Böyük', true)}{money('child', 'Uşaq (2–11 yaş)')}{money('infant', 'Körpə (0–1 yaş)')}</>}
            </div>
            {!perPackage && tour.rooms.length > 0 && (
              <div className="mt-6">
                <h4 className="type-label mb-2 text-fg">Otaq növünə görə fərqli qiymət</h4>
                <p className="type-caption mb-3 text-muted">Doldurulmayan otaq üçün ümumi qiymət tətbiq olunur.</p>
                <div className="flex flex-col gap-3">
                  {tour.rooms.map((r) => (
                    <div key={r.id} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_1fr]">
                      <p className="type-p-body font-semibold text-fg sm:pb-3">{r.name}</p>
                      <Field label={`Böyük, ${cur}`}><Input type="number" min={0} step="0.01" value={prices.rooms[r.id]?.adult ?? ''} onChange={(e) => setPrices({ ...prices, rooms: { ...prices.rooms, [r.id]: { adult: e.target.value, child: prices.rooms[r.id]?.child ?? '' } } })} /></Field>
                      <Field label={`Uşaq, ${cur}`}><Input type="number" min={0} step="0.01" value={prices.rooms[r.id]?.child ?? ''} onChange={(e) => setPrices({ ...prices, rooms: { ...prices.rooms, [r.id]: { adult: prices.rooms[r.id]?.adult ?? '', child: e.target.value } } })} /></Field>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
  );
}

