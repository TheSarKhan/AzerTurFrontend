import { ArrowRight, CalendarDays, Clock, Heart, MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { useFavorites } from '../lib/favorites';
import { dateLong, duration, money, placeLabel } from '../lib/format';
import type { TourCardData } from '../lib/types';
import { Flag } from './Flag';
import { Photo } from './ui';

export function TourCard({ tour }: { tour: TourCardData }) {
  const { has, toggle } = useFavorites();
  const saved = has(tour.id);
  const to = `/tours/${tour.slug}`;
  return (
    <article className="listing">
      <Link className="listing-photo" to={to} tabIndex={-1} aria-hidden="true">
        <Photo fileId={tour.coverFileId} category={tour.category} />
        {tour.discountPercent > 0 && <span className="badge-discount">-{tour.discountPercent}%</span>}
      </Link>
      <button className={'heart ' + (saved ? 'saved' : '')} onClick={() => toggle(tour)} aria-label={saved ? 'Seçilmişlərdən çıxar' : 'Seçilmişlərə əlavə et'} aria-pressed={saved}>
        <Heart size={20} fill={saved ? 'currentColor' : 'none'} />
      </button>
      <div className="listing-content">
        <Link className="listing-title" to={to}>
          {tour.title}
        </Link>
        <div className="listing-location">
          <Flag country={tour.country} fallback={<MapPin size={15} />} />
          {placeLabel(tour.city, tour.country)}
        </div>
        <div className="listing-meta">
          <span>
            <Clock size={15} />
            {duration(tour.durationDays, tour.durationNights)}
          </span>
          {tour.nextDeparture && (
            <span>
              <CalendarDays size={15} />
              {dateLong(tour.nextDeparture)}
            </span>
          )}
        </div>
        <div className="listing-bottom">
          <div>
            <span>{tour.priceUnit === 'PERSON' ? 'nəfər üçün' : 'paket üçün'}</span>
            <strong>
              {tour.oldPrice ? <span className="listing-old">{money(tour.oldPrice, tour.currency)}</span> : null}
              {money(tour.price, tour.currency)}
            </strong>
          </div>
          <Link to={to} className="card-link" aria-label={`${tour.title} ətraflı bax`}>
            <ArrowRight size={19} />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** `oneRow`: the home page passes extra cards and the stylesheet shows exactly as many as fit the screen in one row. */
export function TourGrid({ items, list, oneRow }: { items: TourCardData[]; list?: boolean; oneRow?: boolean }) {
  return (
    <div className={'listings ' + (list ? 'list-view ' : '') + (oneRow ? 'one-row' : '')}>
      {items.map((t) => (
        <TourCard key={t.id} tour={t} />
      ))}
    </div>
  );
}

export function TourGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="listings">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="listing" aria-hidden="true">
          <div className="listing-photo skeleton" />
          <div className="listing-content" style={{ display: 'grid', gap: 10 }}>
            <div className="skeleton" style={{ height: 14, width: '40%' }} />
            <div className="skeleton" style={{ height: 20 }} />
            <div className="skeleton" style={{ height: 14, width: '60%' }} />
          </div>
        </div>
      ))}
    </div>
  );
}
