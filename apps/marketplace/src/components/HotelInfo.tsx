import { ExternalLink, MapPin, Star } from 'lucide-react';
import { useState } from 'react';
import { fileUrl } from '../lib/api';
import type { Hotel } from '../lib/types';

export function Stars({ count }: { count: number }) {
  return (
    <span className="room-stars" role="img" aria-label={`${count} ulduz`}>
      {Array.from({ length: count }, (_, i) => <Star key={i} size={13} fill="currentColor" />)}
    </span>
  );
}

export const hasHotelInfo = (h: Hotel | undefined): h is Hotel => Boolean(h && (h.photoFileIds.length > 0 || h.latitude !== null));

/** Photos of a hotel and where it is. */
export function HotelInfo({ hotel }: { hotel: Hotel }) {
  const [shown, setShown] = useState(0);
  const photo = hotel.photoFileIds[shown] ?? hotel.photoFileIds[0];
  const { latitude: lat, longitude: lng } = hotel;
  return (
    <div className="hotel-info">
      {photo && (
        <div>
          <img className="hotel-photo" src={fileUrl(photo) ?? ''} alt={hotel.name} />
          {hotel.photoFileIds.length > 1 && (
            <div className="hotel-thumbs">
              {hotel.photoFileIds.map((id, i) => (
                <button type="button" key={id} aria-pressed={id === photo} aria-label={`Şəkil ${i + 1}`} onClick={() => setShown(i)}>
                  <img src={fileUrl(id) ?? ''} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {lat !== null && lng !== null && (
        <>
          <iframe className="hotel-map" title={`${hotel.name} xəritədə`} loading="lazy"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.012},${lat - 0.007},${lng + 0.012},${lat + 0.007}&layer=mapnik&marker=${lat},${lng}`} />
          {hotel.address && <p className="hotel-address"><MapPin size={16} />{hotel.address}</p>}
          <a className="hotel-link" href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`} target="_blank" rel="noreferrer">
            Google Xəritədə aç <ExternalLink size={14} />
          </a>
        </>
      )}
    </div>
  );
}
