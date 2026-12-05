import { Minus, Plus } from 'lucide-react';
import { errorMessage } from '@aztrip/api';
import { dateLong, money } from '../lib/format';
import { MAX_ADULTS, MAX_CHILDREN, MAX_INFANTS, type Selection } from '../lib/selection';
import type { Quote, TourDetailData } from '../lib/types';

function Count({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="count-row">
      <span>{label}</span>
      <div className="counter">
        <button type="button" aria-label={`${label} sayını azalt`} disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus size={15} />
        </button>
        <strong>{value}</strong>
        <button type="button" aria-label={`${label} sayını artır`} disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus size={15} />
        </button>
      </div>
    </div>
  );
}

/** Departure, travellers and room: the same fields on the tour page and in step one of the booking. */
export function SelectionFields({ tour, value, onChange }: { tour: TourDetailData; value: Selection; onChange: (v: Selection) => void }) {
  return (
    <>
      <label className="flow-label">
        Gediş tarixi
        <select value={value.departureId} onChange={(e) => onChange({ ...value, departureId: e.target.value })}>
          {tour.departures.map((d) => (
            <option key={d.id} value={d.id} disabled={d.available <= 0}>
              {dateLong(d.departureDate)}
              {d.available <= 0 ? ' (yer yoxdur)' : d.available <= 5 ? ` (${d.available} yer qalıb)` : ''}
            </option>
          ))}
        </select>
      </label>
      <div className="selection-counts">
        {/* a baby travels on an adult's lap, so there are never more infants than adults */}
        <Count label="Böyük" value={value.adults} min={1} max={MAX_ADULTS} onChange={(adults) => onChange({ ...value, adults, infants: Math.min(value.infants, adults) })} />
        <Count label="Uşaq (2–11 yaş)" value={value.children} min={0} max={MAX_CHILDREN} onChange={(children) => onChange({ ...value, children })} />
        <Count label="Körpə (0–1 yaş)" value={value.infants} min={0} max={Math.min(MAX_INFANTS, value.adults)} onChange={(infants) => onChange({ ...value, infants })} />
      </div>
      {tour.rooms.length > 0 && (
        <label className="flow-label">
          Otaq növü
          <select value={value.roomId ?? ''} onChange={(e) => onChange({ ...value, roomId: e.target.value || null })}>
            {tour.rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </>
  );
}

export function PriceBreakdown({ quote, loading, error }: { quote?: Quote; loading: boolean; error: unknown }) {
  if (error) return <div className="price-breakdown"><div><span style={{ color: '#b91c1c' }}>{errorMessage(error)}</span></div></div>;
  if (!quote) return <div className="price-breakdown" aria-busy={loading}><div className="skeleton" style={{ height: 18 }} /><div className="skeleton" style={{ height: 22 }} /></div>;
  return (
    <div className="price-breakdown" aria-busy={loading} style={{ opacity: loading ? 0.6 : 1 }}>
      {quote.lines.map((l, i) => (
        <div key={i}>
          <span>
            {l.quantity > 1 ? `${l.quantity} × ` : ''}
            {l.description}
          </span>
          <strong>{money(l.total, quote.currency)}</strong>
        </div>
      ))}
      {quote.discount > 0 && (
        <div>
          <span>Endirim ({quote.discountPercent}%)</span>
          <strong>-{money(quote.discount, quote.currency)}</strong>
        </div>
      )}
      <div className="price-total">
        <span>Ümumi qiymət</span>
        <strong>{money(quote.total, quote.currency)}</strong>
      </div>
    </div>
  );
}
