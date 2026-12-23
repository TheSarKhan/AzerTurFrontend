import { useQuery } from '@tanstack/react-query';
import { Facts } from '../components/Facts';
import { errorMessage, isApiError } from '@aztrip/api';
import { BedDouble, Building2, Bus, CalendarDays, Check, Clock, Heart, Image as ImageIcon, Luggage, MapPin, Maximize2, Plane, ShieldCheck, Utensils, X, Tag, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import '../styles/tour-detail.css';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { HotelInfo, hasHotelInfo } from '../components/HotelInfo';
import { RoomList } from '../components/RoomList';
import { PriceBreakdown, SelectionFields } from '../components/SelectionPanel';
import { TourGrid } from '../components/TourCard';
import { Crumb, Dialog, Empty, ErrorBox, Notice, Photo, Skeleton, useTitle } from '../components/ui';
import { api, fileUrl, P } from '../lib/api';
import { openAuth } from '../lib/authDialog';
import { useFavorites } from '../lib/favorites';
import { Flag } from '../components/Flag';
import { dateLong, duration, mealLabel, money, placeLabel } from '../lib/format';
import { roomPrice, saveSelection, useQuote, useSelection } from '../lib/selection';
import type { TourCardData, TourDetailData } from '../lib/types';

/** The photo card takes the shape of the photo itself (from a tall story poster to a 4:3 landscape), so nothing is cut off. */
function TourPhoto({ tour, onOpen }: { tour: TourDetailData; onOpen: () => void }) {
  const first = tour.media[0];
  if (!first)
    return (
      <div className="tour-photo">
        <Photo category={tour.category} eager />
      </div>
    );
  return (
    <button type="button" className="tour-photo" onClick={onOpen} aria-label="Tur şəkillərini aç">
      <img src={fileUrl(first.fileId) ?? ''} alt={first.alt ?? ''} />
      <span>
        {tour.media.length > 1 ? <><ImageIcon size={15} />{tour.media.length} foto</> : <><Maximize2 size={15} />Şəkli böyüt</>}
      </span>
    </button>
  );
}

function Loaded({ tour }: { tour: TourDetailData }) {
  const nav = useNavigate();
  const { status } = useAuth();
  const [sel, setSel] = useSelection(tour);
  const { quote, loading, error } = useQuote(tour, sel);
  const standing = tour.departures.find((d) => d.id === sel.departureId)?.departureDate === null;
  const needDates = standing && !(sel.wantedDate && sel.wantedEndDate);
  const [gallery, setGallery] = useState(false);
  const fav = useFavorites();
  const similar = useQuery({ queryKey: ['similar', tour.slug], queryFn: () => api.get<TourCardData[]>(`${P}/tours/${tour.slug}/similar`) });
  const card: TourCardData = {
    id: tour.id, slug: tour.slug, title: tour.title, category: tour.category, country: tour.country, city: tour.city, durationDays: tour.durationDays, durationNights: tour.durationNights,
    hotelName: tour.hotelName, hotelStars: tour.hotelStars, mealPlan: tour.mealPlan, companyName: tour.company.name, companySlug: tour.company.slug, companyLogoFileId: tour.company.logoFileId,
    price: tour.price, oldPrice: tour.oldPrice, currency: tour.currency, priceUnit: tour.priceMode === 'PER_PACKAGE' ? 'PACKAGE' : 'PERSON', discountPercent: tour.discountPercent,
    nextDeparture: tour.departures.find((d) => d.departureDate)?.departureDate ?? null, seatsAvailable: tour.seatsAvailable, coverFileId: tour.coverFileId, sponsored: tour.sponsored, transferIncluded: tour.transferIncluded,
  };
  const saved = fav.has(tour.id);
  const soldOut = !tour.departures.some((d) => d.available > 0);
  const media = tour.media;
  const hotels = tour.rooms.filter((r) => r.stars).length;
  const hotel = tour.hotelName ? `${tour.hotelName}${tour.hotelStars ? `, ${tour.hotelStars} ulduz` : ''}` : hotels > 1 ? `${hotels} otel arasından seçim` : null;
  const transfer = tour.transferIncluded ? tour.transferInfo ?? 'Transfer qiymətə daxildir' : null;
  const keys = (
    [
      [BedDouble, 'Otel', hotel],
      [Utensils, 'Qidalanma', tour.mealPlan ? mealLabel(tour.mealPlan) : null],
      tour.flightInfo ? [Plane, 'Uçuş', tour.flightInfo] : [Bus, 'Nəqliyyat', transfer ?? 'Qiymətə daxil deyil'],
      [Luggage, 'Baqaj', tour.baggageInfo],
      [Bus, 'Transfer', tour.flightInfo ? transfer : null],
      [MapPin, 'Yola düşmə', tour.departurePoint],
    ] as [LucideIcon, string, string | null][]
  ).filter((k): k is [LucideIcon, string, string] => Boolean(k[2]));
  const terms = tour.paymentTerms && tour.cancellationTerms ? 'Ödəniş və ləğv şərtləri' : tour.paymentTerms ? 'Ödəniş şərtləri' : 'Ləğv şərtləri';
  const go = () => {
    saveSelection(tour.slug, sel);
    const next = `/booking/${tour.slug}`;
    // signed out: ask right here, on the tour, and continue to the booking afterwards
    if (status === 'anonymous') openAuth({ next, reason: 'Rezervasiya üçün daxil ol və ya hesab yarat. Seçimlərin saxlanılıb.' });
    else nav(next);
  };
  const total = quote ? money(quote.total, quote.currency) : '';
  // the headline follows the chosen hotel and date, so it always agrees with the adult line of the total below
  const adultPrice = roomPrice(tour, sel.departureId, sel.roomId ?? '') ?? tour.price;

  return (
    <main className="shell page-content tour-page">
      <Crumb items={[['Turlar', '/tours'], [tour.city ?? tour.country]]} />
      <div className="tour-layout">
        <div className="tour-content">
          <div className="tour-intro">
            <TourPhoto tour={tour} onOpen={() => setGallery(true)} />
            <div className="tour-title">
              <h1>{tour.title}</h1>
              <div className="tour-place">
                <Flag country={tour.country} fallback={<MapPin size={16} />} />
                {placeLabel(tour.city, tour.country)}
              </div>
              <Facts
                items={[
                  [Tag, tour.category],
                  [Clock, duration(tour.durationDays, tour.durationNights)],
                  [CalendarDays, tour.departures.find((d) => d.departureDate) ? dateLong(tour.departures.find((d) => d.departureDate)?.departureDate) : tour.departures.length ? 'Tarix razılaşma ilə' : null],
                ]}
              />
            </div>
            <div className="tour-lead">
              {tour.summary && <p>{tour.summary}</p>}
              <div className="tour-keys">
                {keys.map(([Icon, title, text]) => (
                  <div key={title}>
                    <Icon size={20} />
                    <div>
                      <strong>{title}</strong>
                      <span>{text}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <section className="tour-section" id="overview-tour">
            <h2>Tur haqqında</h2>
            <p>{tour.description ?? tour.summary}</p>
          </section>

          {/* the tour's own hotel; hotels offered as choices are shown in the list below */}
          {tour.hotels.filter((h) => !tour.rooms.some((r) => r.hotelId === h.id)).filter(hasHotelInfo).map((h) => (
            <section className="tour-section" key={h.id}>
              <h2>{h.name}</h2>
              <HotelInfo hotel={h} />
            </section>
          ))}

          {tour.rooms.length > 1 && <RoomList tour={tour} value={sel} onChange={setSel} />}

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
                {tour.included.length > 0 && (
                  <div className="is-included">
                    <h3>Daxildir</h3>
                    {tour.included.map((t) => <p key={t}><Check size={17} />{t}</p>)}
                  </div>
                )}
                {tour.excluded.length > 0 && (
                  <div className="is-excluded">
                    <h3>Daxil deyil</h3>
                    {tour.excluded.map((t) => <p key={t}><X size={17} />{t}</p>)}
                  </div>
                )}
              </div>
            </section>
          )}

          {(tour.paymentTerms || tour.cancellationTerms) && (
            <section className="tour-section" id="conditions">
              <h2>{terms}</h2>
              {tour.paymentTerms && <p><strong>Ödəniş: </strong>{tour.paymentTerms}</p>}
              {tour.cancellationTerms && <p style={{ marginTop: 8 }}><strong>Ləğv: </strong>{tour.cancellationTerms}</p>}
            </section>
          )}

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
          <div className="reservation-heading"><span className="price-caption">{tour.priceMode === 'PER_PACKAGE' ? 'Bir paket üçün' : 'Bir böyük üçün'}</span>
          <strong className="headline-price">{money(adultPrice, tour.currency)}</strong>
          </div>
          {soldOut ? (
            <Notice>Bu tur üçün hazırda boş yer yoxdur. Digər tarixlər üçün şirkətlə əlaqə saxlamaq üçün sorğu yarada bilərsiniz.</Notice>
          ) : (
            <>
              <p>Gediş və səyahətçi sayını seçin.</p>
              <SelectionFields tour={tour} value={sel} onChange={setSel} />
              <PriceBreakdown quote={quote} loading={loading} error={error} />
              {isApiError(error) && error.status === 409 ? null : (
                <button className="primary full" onClick={go} disabled={!sel.departureId || Boolean(error) || needDates}>
                  Rezervasiya sorğusu
                </button>
              )}
            </>
          )}
          <button className="outline full panel-save" onClick={() => fav.toggle(card)} aria-pressed={saved}>
            <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
            {saved ? 'Yadda saxlanılıb' : 'Yadda saxla'}
          </button>
        </aside>
      </div>

      {!soldOut && (
        <div className="mobile-booking">
          <div>
            <span>Ümumi qiymət</span>
            <strong>{total || money(tour.price, tour.currency)}</strong>
          </div>
          <button className="primary" onClick={go} disabled={!sel.departureId || Boolean(error) || needDates}>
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
        <Skeleton style={{ height: 300, borderRadius: 16 }} />
      </main>
    );
  if (isApiError(tour.error) && tour.error.status === 404) return <main className="shell page-content"><Empty image="error-404" title="Tur tapılmadı" copy="Bu elan silinib və ya hazırda yayımda deyil." to="/tours" action="Bütün turlara bax" /></main>;
  if (tour.isError || !tour.data) return <main className="shell page-content"><ErrorBox message={errorMessage(tour.error)} onRetry={() => void tour.refetch()} /></main>;
  return <Loaded key={tour.data.id} tour={tour.data} />;
}
