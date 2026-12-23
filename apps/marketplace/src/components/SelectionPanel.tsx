import { Minus, Plus } from 'lucide-react';
import { errorMessage } from '@aztrip/api';
import { dateLong, money } from '../lib/format';
import { MAX_PARTY, type Selection } from '../lib/selection';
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

/** Departure and travellers. The hotel or room type is picked from the cards in RoomList. */
export function SelectionFields({ tour, value, onChange }: { tour: TourDetailData; value: Selection; onChange: (v: Selection) => void }) {
  const free = Math.max(0, MAX_PARTY - value.adults - value.children - value.infants);
  return (
    <>
      {!(tour.departures.length === 1 && tour.departures[0]?.departureDate === null) && <label className="flow-label">
        Gediş tarixi
        <select value={value.departureId} onChange={(e) => onChange({ ...value, departureId: e.target.value })}>
          {tour.departures.map((d) => (
            <option key={d.id} value={d.id} disabled={d.available <= 0}>
              {d.departureDate ? dateLong(d.departureDate) : 'Tarix razılaşma ilə'}
              {d.available <= 0 ? ' (yer yoxdur)' : d.available <= 5 ? ` (${d.available} yer qalıb)` : ''}
            </option>
          ))}
        </select>
      </label>}
      {tour.departures.find((d) => d.id === value.departureId)?.departureDate === null && (
        <>
          <label className="flow-label">
            Gediş tarixi
            <input type="date" required min={new Date().toISOString().slice(0, 10)} value={value.wantedDate ?? ''}
              onChange={(e) => onChange({ ...value, wantedDate: e.target.value || null, wantedEndDate: value.wantedEndDate && e.target.value && value.wantedEndDate < e.target.value ? e.target.value : value.wantedEndDate })} />
          </label>
          <label className="flow-label">
            Qayıdış tarixi
            <input type="date" required min={value.wantedDate || new Date().toISOString().slice(0, 10)} value={value.wantedEndDate ?? ''} onChange={(e) => onChange({ ...value, wantedEndDate: e.target.value || null })} />
            <small className="help-line">Sorğu göndərin, şirkət tarixləri təsdiqləmək üçün sizinlə əlaqə saxlayacaq.</small>
          </label>
        </>
      )}
      <div className="selection-counts">
        {/* a baby travels on an adult's lap, so there are never more infants than adults */}
        <Count label="Böyük" value={value.adults} min={1} max={value.adults + free} onChange={(adults) => onChange({ ...value, adults, infants: Math.min(value.infants, adults) })} />
        <Count label="Uşaq (2–11 yaş)" value={value.children} min={0} max={value.children + free} onChange={(children) => onChange({ ...value, children })} />
        <Count label="Körpə (0–1 yaş)" value={value.infants} min={0} max={Math.min(value.adults, value.infants + free)} onChange={(infants) => onChange({ ...value, infants })} />
        {free === 0 && <p className="count-limit">Bir sorğuda ən çox {MAX_PARTY} nəfər ola bilər.</p>}
      </div>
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
