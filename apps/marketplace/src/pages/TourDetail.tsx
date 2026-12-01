import { useQuery } from '@tanstack/react-query';
import { errorMessage, isApiError } from '@aztrip/api';
import { BedDouble, Building2, Check, Clock, GitCompareArrows, Heart, Image as ImageIcon, MapPin, Plane, ShieldCheck, Users, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { PriceBreakdown, SelectionFields } from '../components/SelectionPanel';
import { TourGrid } from '../components/TourCard';
import { Crumb, Dialog, Empty, ErrorBox, Notice, Photo, Skeleton, useTitle } from '../components/ui';
import { api, fileUrl, P } from '../lib/api';
import { useCompare } from '../lib/compare';
import { useFavorites } from '../lib/favorites';
import { duration, mealLabel, money, placeLabel } from '../lib/format';
import { saveSelection, useQuote, useSelection } from '../lib/selection';
import type { TourCardData, TourDetailData } from '../lib/types';

function Loaded({ tour }: { tour: TourDetailData }) {
  const nav = useNavigate();
  const [sel, setSel] = useSelection(tour);
  const { quote, loading, error } = useQuote(tour, sel);
  const [gallery, setGallery] = useState(false);
  const fav = useFavorites();
  const compare = useCompare();
  const similar = useQuery({ queryKey: ['similar', tour.slug], queryFn: () => api.get<TourCardData[]>(`${P}/tours/${tour.slug}/similar`) });
  const international = tour.categoryCode === 'INTERNATIONAL_TOUR';
  const card: TourCardData = {
    id: tour.id, slug: tour.slug, title: tour.title, category: tour.category, country: tour.country, city: tour.city, durationDays: tour.durationDays, durationNights: tour.durationNights,
    hotelName: tour.hotelName, hotelStars: tour.hotelStars, mealPlan: tour.mealPlan, companyName: tour.company.name, companySlug: tour.company.slug, companyLogoFileId: tour.company.logoFileId,
    price: tour.price, oldPrice: tour.oldPrice, currency: tour.currency, priceUnit: tour.priceMode === 'PER_PACKAGE' ? 'PACKAGE' : 'PERSON', discountPercent: tour.discountPercent,
    nextDeparture: tour.departures[0]?.departureDate ?? null, seatsAvailable: tour.seatsAvailable, coverFileId: tour.coverFileId, sponsored: tour.sponsored, transferIncluded: tour.transferIncluded,
  };
  const saved = fav.has(tour.id);
  const soldOut = !tour.departures.some((d) => d.available > 0);
  const media = tour.media;
  const go = () => {
    saveSelection(tour.slug, sel);
    nav(`/booking/${tour.slug}`);
  };
  const total = quote ? money(quote.total, quote.currency) : '';

  return (
    <main className="shell page-content tour-page">
      <Crumb items={[['Turlar', '/tours'], [tour.city ?? tour.country]]} />
      <div className="tour-header">
        <div>
          <div className="tour-place">
            <MapPin size={16} />
            {placeLabel(tour.city, tour.country)}
          </div>
          <h1>{tour.title}</h1>
          <p>
            {tour.category} / {duration(tour.durationDays, tour.durationNights)}
          </p>
        </div>
        <div className="tour-actions">
          <button className="outline" onClick={() => fav.toggle(card)} aria-pressed={saved}>
            <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
            {saved ? 'Yadda saxlanılıb' : 'Yadda saxla'}
          </button>
          <button className="outline" onClick={() => compare.toggle(tour.slug)} aria-pressed={compare.has(tour.slug)}>
            <GitCompareArrows size={18} />
            {compare.has(tour.slug) ? 'Müqayisədədir' : 'Müqayisə et'}
          </button>
        </div>
      </div>

      <div className={`tour-gallery ${media.length >= 3 ? '' : media.length === 2 ? 'two' : 'one'}`}>
        {media.length === 0 ? (
          <button className="gallery-main" onClick={() => setGallery(true)} aria-label="Foto">
            <Photo category={tour.category} eager />
          </button>
        ) : (
          media.slice(0, 3).map((m, i) => (
            <button key={m.id} className={i === 0 ? 'gallery-main' : 'gallery-small'} onClick={() => setGallery(true)} aria-label={m.alt ?? `Foto ${i + 1}`}>
              <img src={fileUrl(m.fileId) ?? ''} alt={m.alt ?? ''} loading={i === 0 ? 'eager' : 'lazy'} />
              {i === Math.min(media.length, 3) - 1 && media.length > 3 && <span className="gallery-more">+{media.length - 3} foto</span>}
            </button>
          ))
        )}
      </div>

      <div className="tour-layout">
        <div className="tour-content">
          <section className="tour-section" id="overview-tour">
            <h2>Tur haqqında</h2>
            <p>{tour.description ?? tour.summary}</p>
            <div className="tour-highlights">
              <div><Clock size={21} /><span>Müddət<strong>{duration(tour.durationDays, tour.durationNights)}</strong></span></div>
              <div><MapPin size={21} /><span>İstiqamət<strong>{tour.city ?? tour.country}</strong></span></div>
              <div><Users size={21} /><span>Tur növü<strong>{tour.category}</strong></span></div>
            </div>
          </section>

          {(tour.hotelName || tour.mealPlan || tour.flightInfo || tour.transferIncluded) && (
            <section className="tour-section" id="hotel-flight">
              <h2>Otel və nəqliyyat</h2>
              <div className="info-grid">
                {(tour.hotelName || tour.mealPlan) && (
                  <div className="info-tile">
                    <BedDouble size={22} />
                    <div>
                      <strong>Yerləşmə</strong>
                      <p>{tour.hotelName ? `${tour.hotelName}${tour.hotelStars ? `, ${tour.hotelStars} ulduz` : ''}` : 'Otel göstərilməyib'}</p>
                      <span>{mealLabel(tour.mealPlan)}</span>
                    </div>
                  </div>
                )}
                <div className="info-tile">
                  <Plane size={22} />
                  <div>
                    <strong>{international ? 'Uçuş' : 'Nəqliyyat'}</strong>
                    <p>{tour.flightInfo ?? (tour.transferIncluded ? tour.transferInfo ?? 'Transfer qiymətə daxildir' : 'Nəqliyyat qiymətə daxil deyil')}</p>
                    {tour.baggageInfo && <span>{tour.baggageInfo}</span>}
                    {tour.departurePoint && <span>Yola düşmə: {tour.departurePoint}</span>}
                  </div>
                </div>
              </div>
            </section>
          )}

          {tour.itinerary.length > 0 && (
            <section className="tour-section" id="itinerary">
              <h2>Günlər üzrə proqram</h2>
              <div className="itinerary">
                {tour.itinerary.map((d) => (
                  <div key={d.dayNumber}>
                    <span>{d.dayNumber}</span>
                    <div>
                      <strong>{d.title}</strong>
                      {d.description && <p>{d.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(tour.included.length > 0 || tour.excluded.length > 0) && (
            <section className="tour-section" id="included">
              <h2>Qiymətə daxil olanlar</h2>
              <div className="included-grid">
                <div>
                  <h3>Daxildir</h3>
                  {tour.included.map((t) => <p key={t}><Check size={17} />{t}</p>)}
                </div>
                <div>
                  <h3>Daxil deyil</h3>
                  {tour.excluded.map((t) => <p key={t}><X size={17} />{t}</p>)}
                </div>
              </div>
            </section>
          )}

          <section className="tour-section" id="conditions">
            <h2>Ödəniş və ləğv şərtləri</h2>
            {tour.paymentTerms && <p><strong>Ödəniş: </strong>{tour.paymentTerms}</p>}
            {tour.cancellationTerms && <p style={{ marginTop: 8 }}><strong>Ləğv: </strong>{tour.cancellationTerms}</p>}
            <Notice>Onlayn ödəniş yoxdur. Sorğunuz şirkətin təsdiqini gözləyir, ödəniş birbaşa şirkətə edilir.</Notice>
          </section>

          <section className="tour-section">
            <h2>Tur təşkilatçısı</h2>
            <div className="organizer">
              <div>{tour.company.logoFileId ? <img src={fileUrl(tour.company.logoFileId) ?? ''} alt="" width={48} height={48} style={{ objectFit: 'cover', borderRadius: 8 }} /> : <Building2 size={23} />}</div>
              <span>
                <strong>{tour.company.name}</strong>
                {tour.company.verified && <small className="verified"><ShieldCheck size={14} /> Təsdiqlənmiş şirkət</small>}
              </span>
              <Link to={`/companies/${tour.company.slug}`}>Profilə bax</Link>
            </div>
          </section>
        </div>

        <aside className="reservation-panel">
          <span className="price-caption">Qiymət / {tour.priceMode === 'PER_PACKAGE' ? 'paket' : 'nəfər'}</span>
          <strong className="headline-price">
            {money(tour.price, tour.currency)}
            <small> başlayan</small>
          </strong>
          {soldOut ? (
            <Notice>Bu tur üçün hazırda boş yer yoxdur. Digər tarixlər üçün şirkətlə əlaqə saxlamaq üçün sorğu yarada bilərsiniz.</Notice>
          ) : (
            <>
              <p>Gediş və səyahətçi sayını seçin.</p>
              <SelectionFields tour={tour} value={sel} onChange={setSel} />
              <PriceBreakdown quote={quote} loading={loading} error={error} />
              {isApiError(error) && error.status === 409 ? null : (
                <button className="primary full" onClick={go} disabled={!sel.departureId || Boolean(error)}>
                  Rezervasiya sorğusu
                </button>
              )}
              <p className="panel-footnote">Sorğu təsdiq demək deyil. Ödəniş birbaşa şirkətə edilir.</p>
            </>
          )}
        </aside>
      </div>

      {!soldOut && (
        <div className="mobile-booking">
          <div>
            <span>Ümumi qiymət</span>
            <strong>{total || money(tour.price, tour.currency)}</strong>
          </div>
          <button className="primary" onClick={go} disabled={!sel.departureId || Boolean(error)}>
            Sorğu yarat
          </button>
        </div>
      )}

      {similar.data && similar.data.length > 0 && (
        <section className="section" style={{ paddingBottom: 0 }}>
          <div className="section-heading"><div><h2>Oxşar turlar</h2></div></div>
          <TourGrid items={similar.data.slice(0, 4)} />
        </section>
      )}

      <Dialog open={gallery} onClose={() => setGallery(false)} title="Tur qalereyası">
        {media.length === 0 ? (
          <div className="gallery-empty">
            <ImageIcon size={32} />
            <p>Bu tur üçün hələ foto əlavə edilməyib.</p>
          </div>
        ) : (
          <div className="gallery-grid">
            {media.map((m) => <img key={m.id} src={fileUrl(m.fileId) ?? ''} alt={m.alt ?? ''} loading="lazy" />)}
          </div>
        )}
      </Dialog>
    </main>
  );
}

export function TourDetailPage() {
  const { slug = '' } = useParams();
  const tour = useQuery({ queryKey: ['tour', slug], queryFn: () => api.get<TourDetailData>(`${P}/tours/${slug}`), retry: (n, e) => (isApiError(e) && e.status < 500 ? false : n < 2) });
  useTitle(tour.data?.title);
  if (tour.isLoading)
    return (
      <main className="shell page-content tour-page">
        <Skeleton style={{ height: 24, width: 260, marginBottom: 16 }} />
        <Skeleton style={{ height: 340, borderRadius: 16 }} />
      </main>
    );
  if (isApiError(tour.error) && tour.error.status === 404) return <main className="shell page-content"><Empty image="error-404" title="Tur tapılmadı" copy="Bu elan silinib və ya hazırda yayımda deyil." to="/tours" action="Bütün turlara bax" /></main>;
  if (tour.isError || !tour.data) return <main className="shell page-content"><ErrorBox message={errorMessage(tour.error)} onRetry={() => void tour.refetch()} /></main>;
  return <Loaded key={tour.data.id} tour={tour.data} />;
}
