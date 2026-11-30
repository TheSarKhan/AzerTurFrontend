import { Clock, Heart, Image as ImageIcon, MapPin, UtensilsCrossed, Building2, Star } from 'lucide-react';
import { cn } from '../lib/cn';
import { formatDate, formatMoney } from '../lib/format';
import { useLink } from './provider';

export interface TourCardData {
  title: string;
  to: string;
  imageUrl?: string | null;
  location: string;
  duration?: string;
  hotel?: string | null;
  stars?: number | null;
  meal?: string | null;
  provider: string;
  price: number | string | null;
  oldPrice?: number | string | null;
  currency: string;
  /** "nəfər başına" or "paket" */
  unit?: string;
  discountPercent?: number;
  nextDeparture?: string | null;
  sponsored?: boolean;
  soldOut?: boolean;
}

/**
 * Real photo at 4:3, location, title, then one fact per line (no dot separators), provider, price with its unit.
 * The whole card is one link; the favourite button sits above it.
 */
export function TourCard({ tour, layout = 'grid', favorite, onToggleFavorite, className }: { tour: TourCardData; layout?: 'grid' | 'list'; favorite?: boolean; onToggleFavorite?: () => void; className?: string }) {
  const Link = useLink();
  const list = layout === 'list';
  return (
    <article className={cn('group relative flex overflow-hidden rounded-card border border-line bg-white transition-shadow duration-150 hover:shadow-md', list ? 'flex-col sm:flex-row' : 'flex-col', className)}>
      <div className={cn('relative shrink-0 overflow-hidden bg-page-alt', list ? 'aspect-[4/3] sm:w-72' : 'aspect-[4/3] w-full')}>
        {tour.imageUrl ? (
          <img src={tour.imageUrl} alt="" loading="lazy" decoding="async" className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]" />
        ) : (
          <div className="flex size-full items-center justify-center text-line-input" aria-hidden="true">
            <ImageIcon size={32} />
          </div>
        )}
        {tour.soldOut && <div className="absolute inset-x-0 bottom-0 bg-fg/80 px-3 py-1.5 text-sm font-semibold text-white">Yerlər tükənib</div>}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
        <div className="flex min-w-0 items-center gap-1.5 text-sm text-fg-2">
          <MapPin size={16} className="shrink-0" aria-hidden="true" />
          <span className="truncate">{tour.location}</span>
        </div>
        <h3 className="type-p-card line-clamp-2 min-h-12 text-fg">
          <Link to={tour.to} className="after:absolute after:inset-0 after:content-[''] focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-info focus-visible:outline-none">
            {tour.title}
          </Link>
        </h3>
        <ul className="flex flex-col gap-1.5 text-sm text-fg-2">
          {tour.duration && (
            <li className="flex items-center gap-2">
              <Clock size={16} className="shrink-0 text-muted" aria-hidden="true" />
              {tour.duration}
            </li>
          )}
          {tour.hotel && (
            <li className="flex items-center gap-2">
              <Building2 size={16} className="shrink-0 text-muted" aria-hidden="true" />
              <span className="truncate">{tour.hotel}</span>
              {tour.stars ? (
                <span className="inline-flex shrink-0 items-center gap-0.5 text-fg" aria-label={`${tour.stars} ulduz`}>
                  <Star size={13} className="fill-brand text-brand" aria-hidden="true" />
                  <span className="num text-xs font-semibold">{tour.stars}</span>
                </span>
              ) : null}
            </li>
          )}
          {tour.meal && (
            <li className="flex items-center gap-2">
              <UtensilsCrossed size={16} className="shrink-0 text-muted" aria-hidden="true" />
              {tour.meal}
            </li>
          )}
        </ul>
        <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-3">
          <div className="min-w-0">
            <p className="type-caption truncate text-muted">{tour.provider}</p>
            {tour.sponsored && <p className="type-caption text-muted">Sponsorlu</p>}
            {tour.nextDeparture && <p className="type-caption text-fg-2">Ən yaxın tarix: {formatDate(tour.nextDeparture, false)}</p>}
          </div>
          <div className="shrink-0 text-right">
            {tour.oldPrice ? <p className="num text-sm text-muted line-through">{formatMoney(tour.oldPrice, tour.currency)}</p> : null}
            <p className="num text-xl font-bold text-fg">
              {tour.price === null ? '—' : formatMoney(tour.price, tour.currency)}
              {tour.discountPercent ? <span className="ml-2 text-sm font-semibold text-success">−{tour.discountPercent}%</span> : null}
            </p>
            {tour.unit && <p className="type-caption text-muted">{tour.unit}</p>}
          </div>
        </div>
      </div>

      {onToggleFavorite && (
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-pressed={favorite}
          aria-label={favorite ? 'Seçilmişlərdən çıxar' : 'Seçilmişlərə əlavə et'}
          className="absolute right-3 top-3 z-10 flex size-10 items-center justify-center rounded-full bg-white text-fg-2 shadow-sm hover:text-primary max-md:size-11"
        >
          <Heart size={20} className={cn(favorite && 'fill-primary text-primary')} />
        </button>
      )}
    </article>
  );
}
