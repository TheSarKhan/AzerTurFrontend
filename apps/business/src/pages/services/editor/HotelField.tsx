import { useQuery } from '@tanstack/react-query';
import { Button, IconButton } from '@aztrip/ui';
import type { Hotel } from '@aztrip/api';
import { BedDouble, X } from 'lucide-react';
import { useState } from 'react';
import { api, B } from '../../../lib/api';
import { HotelDialog, HotelThumb } from './HotelDialog';

/** The hotel linked to a tour or a room option: shows it with its photo, or offers to pick one. */
export function HotelField({ hotelId, onPick, onClear, countryId, cityId }: { hotelId: string | null; onPick: (h: Hotel) => void; onClear: () => void; countryId?: string | null; cityId?: string | null }) {
  const [open, setOpen] = useState(false);
  const hotel = useQuery({ queryKey: ['hotel', hotelId], enabled: Boolean(hotelId), queryFn: () => api.get<Hotel>(`${B}/hotels/${hotelId}`) });
  return (
    <>
      {hotelId && hotel.data ? (
        <div className="flex items-center gap-3 rounded-card border border-line p-2">
          <HotelThumb hotel={hotel.data} />
          <span className="min-w-0 flex-1">
            <span className="type-label block truncate text-fg">{hotel.data.name}</span>
            <span className="type-caption block text-muted">
              {hotel.data.photoFileIds.length ? `${hotel.data.photoFileIds.length} şəkil` : 'Şəkil yoxdur'}, {hotel.data.latitude != null ? 'xəritədə var' : 'xəritədə yoxdur'}
            </span>
          </span>
          <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>Dəyiş</Button>
          <IconButton label="Oteli çıxar" onClick={onClear}><X size={16} /></IconButton>
        </div>
      ) : (
        <div>
          <Button variant="secondary" size="sm" iconStart={<BedDouble size={16} />} onClick={() => setOpen(true)}>Otel bazasından seç</Button>
        </div>
      )}
      {open && <HotelDialog countryId={countryId} cityId={cityId} onClose={() => setOpen(false)} onPick={(h) => { onPick(h); setOpen(false); }} />}
    </>
  );
}
