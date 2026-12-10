import { Check, MapPin } from 'lucide-react';
import { useState } from 'react';
import { fileUrl } from '../lib/api';
import { money } from '../lib/format';
import { roomPrice, type Selection } from '../lib/selection';
import type { Hotel, TourDetailData } from '../lib/types';
import { HotelInfo, Stars, hasHotelInfo } from './HotelInfo';
import { Dialog } from './ui';

const SHOWN = 6;

/** Every hotel (or room type) with its price, cheapest first, so they can be compared without opening a dropdown. */
export function RoomList({ tour, value, onChange }: { tour: TourDetailData; value: Selection; onChange: (v: Selection) => void }) {
  const [all, setAll] = useState(false);
  const [shown, setShown] = useState<Hotel | null>(null);
  const hotels = tour.rooms.some((r) => r.stars);
  const rows = tour.rooms.map((room) => ({ room, price: roomPrice(tour, value.departureId, room.id) })).sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
  // the chosen one stays visible when the list is folded
  const visible = all ? rows : rows.filter((r, i) => i < SHOWN || r.room.id === value.roomId);

  return (
    <section className="tour-section" id="rooms">
      <h2>{hotels ? 'Otel seçimi' : 'Yerləşmə variantları'}</h2>
      <p>Qiymət {tour.priceMode === 'PER_PACKAGE' ? 'bir paket' : 'bir böyük'} üçündür.</p>
      <div className="room-list">
        {visible.map(({ room, price }) => {
          const chosen = room.id === value.roomId;
          const hotel = tour.hotels.find((h) => h.id === room.hotelId);
          const photo = hotel?.photoFileIds[0];
          return (
            <div key={room.id} className={chosen ? 'room-card chosen' : 'room-card'}>
              <button type="button" className="room-row" aria-pressed={chosen} onClick={() => onChange({ ...value, roomId: room.id })}>
                <span className="room-check">{chosen && <Check size={14} strokeWidth={3} />}</span>
                {photo && <img className="room-thumb" src={fileUrl(photo) ?? ''} alt="" loading="lazy" />}
                <span className="room-name">
                  <strong>{room.name}</strong>
                  {room.stars ? <Stars count={room.stars} /> : null}
                  {room.description && <small>{room.description}</small>}
                </span>
                {price !== null && <strong className="room-price">{money(price, tour.currency)}</strong>}
              </button>
              {hasHotelInfo(hotel) && (
                <button type="button" className="room-info" onClick={() => setShown(hotel)}>
                  <MapPin size={14} />
                  {hotel.photoFileIds.length > 0 ? (hotel.latitude !== null ? 'Şəkillər və xəritə' : 'Şəkillər') : 'Xəritədə bax'}
                </button>
              )}
            </div>
          );
        })}
      </div>
      {rows.length > SHOWN && (
        <button type="button" className="outline room-more" onClick={() => setAll(!all)}>
          {all ? 'Daha az göstər' : `Hamısını göstər (${rows.length})`}
        </button>
      )}
      <Dialog open={shown !== null} onClose={() => setShown(null)} title={shown?.name ?? ''}>
        {shown && <HotelInfo key={shown.id} hotel={shown} />}
      </Dialog>
    </section>
  );
}
