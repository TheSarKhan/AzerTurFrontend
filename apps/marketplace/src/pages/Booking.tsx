import { useMutation, useQuery } from '@tanstack/react-query';
import { EMAIL_HINT, emailIssue, errorMessage, isApiError } from '@aztrip/api';
import { ArrowLeft, ArrowRight, BedDouble, CalendarDays, Check, MapPin, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { SignInGate } from '../components/AuthDialog';
import { ConfirmEmail } from '../components/ConfirmEmail';
import { Stars } from '../components/HotelInfo';
import { RoomList } from '../components/RoomList';
import { PriceBreakdown, SelectionFields } from '../components/SelectionPanel';
import { Crumb, Empty, ErrorBox, Notice, Skeleton, useTitle } from '../components/ui';
import { api, fileUrl, P } from '../lib/api';
import { fieldErrors, phoneIssue } from '../lib/form';
import { dateLong, dateTime, money, paxText } from '../lib/format';
import { useQuote, useSelection } from '../lib/selection';
import type { BookingConfirmation, TourDetailData } from '../lib/types';

const LAST = 'aztrip-last-booking';

function Flow({ tour }: { tour: TourDetailData }) {
  const nav = useNavigate();
  const { me } = useAuth();
  const [step, setStep] = useState(0);
  const [sel, setSel] = useSelection(tour);
  const { quote, loading, error: quoteError } = useQuote(tour, sel);
  const [name, setName] = useState(me?.user.fullName ?? '');
  const [phone, setPhone] = useState(me?.user.phone ?? '');
  const [email, setEmail] = useState(me?.user.email ?? '');
  const [people, setPeople] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const count = sel.adults + sel.children + sel.infants;
  const paxLabel = (i: number) => (i < sel.adults ? '' : i < sel.adults + sel.children ? '(uşaq)' : '(körpə)');
  const departure = tour.departures.find((d) => d.id === sel.departureId);
  const room = tour.rooms.find((r) => r.id === sel.roomId);
  // the chosen room's hotel, or the tour's own hotel when the rooms are only room types
  const hotel = room?.hotelId ? tour.hotels.find((h) => h.id === room.hotelId) : tour.hotels.find((h) => !tour.rooms.some((r) => r.hotelId === h.id));
  const photo = hotel?.photoFileIds[0] ?? tour.coverFileId;

  const send = useMutation({
    mutationFn: () =>
      api.post<BookingConfirmation>(`${P}/bookings`, {
        tourId: tour.id, departureId: sel.departureId, roomOptionId: sel.roomId ?? undefined, adults: sel.adults, children: sel.children, infants: sel.infants,
        packages: tour.priceMode === 'PER_PACKAGE' ? 1 : undefined,
        contact: { name: name.trim(), phone: phone.trim(), email: email.trim() || undefined },
        travelers: Array.from({ length: count }, (_, i) => ({ fullName: (people[i] ?? '').trim() || (i === 0 ? name.trim() : `${i + 1}. səyahətçi`), passengerType: i < sel.adults ? 'ADULT' : i < sel.adults + sel.children ? 'CHILD' : 'INFANT', lead: i === 0 })),
        note: note.trim() || undefined, acceptTerms: consent, preferredDate: departure?.departureDate === null ? sel.wantedDate ?? undefined : undefined, preferredEndDate: departure?.departureDate === null ? sel.wantedEndDate ?? undefined : undefined,
      }),
    onSuccess: (c) => {
      try {
        sessionStorage.setItem(LAST, JSON.stringify(c));
      } catch {
        /* the confirmation page falls back to tracking */
      }
      nav('/booking/success', { replace: true });
    },
    onError: (e) => {
      const f = fieldErrors(e);
      setErrors(f);
      setFailure(Object.keys(f).length ? null : errorMessage(e));
      if (Object.keys(f).some((k) => k.startsWith('contact'))) setStep(1);
    },
  });

  function contactStep(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!name.trim()) local['contact.name'] = 'Ad tələb olunur';
    if (!phone.trim()) local['contact.phone'] = 'Telefon tələb olunur';
    else if (phoneIssue(phone)) local['contact.phone'] = 'Telefon nömrəsi düzgün deyil';
    if (emailIssue(email)) local['contact.email'] = EMAIL_HINT;
    setErrors(local);
    if (Object.keys(local).length === 0) setStep(2);
  }

  return (
    <main className="shell page-content flow-page">
      <Crumb items={[['Turlar', '/tours'], [tour.title, `/tours/${tour.slug}`], ['Rezervasiya sorğusu']]} />
      <div className="flow-title">
        <h1>Rezervasiya sorğusu</h1>
        <p>Seçimlərini yoxla və məlumatlarını daxil et.</p>
      </div>
      <ol className="flow-steps">
        {['Variant seçimi', 'Əlaqə və səyahətçilər', 'Yekun baxış'].map((label, i) => (
          <li key={label} className={step === i ? 'current' : step > i ? 'complete' : ''}>
            <span>{step > i ? <Check size={16} /> : i + 1}</span>
            {label}
          </li>
        ))}
      </ol>
      <div className="booking-flow-grid">
        <div className="flow-card">
          {step === 0 && (
            <>
              <h2>Səyahətini seç</h2>
              <div className="trip-fields">
                <SelectionFields tour={tour} value={sel} onChange={setSel} />
              </div>
              {tour.rooms.length > 1 && <RoomList tour={tour} value={sel} onChange={setSel} />}
              <div className="flow-actions">
                <button className="primary" disabled={!sel.departureId || Boolean(quoteError)} onClick={() => setStep(1)}>
                  Davam et <ArrowRight size={17} />
                </button>
              </div>
              {quoteError ? <p className="flow-error" role="alert">{errorMessage(quoteError)}</p> : null}
            </>
          )}

          {step === 1 && (
            <form onSubmit={contactStep} noValidate>
              <h2>Əlaqə və səyahətçilər</h2>
              <p>Şirkətin əlaqə saxlaması üçün məlumatları daxil edin.</p>
              <div className="form-columns">
                <label>
                  Ad və soyad
                  <input value={name} onChange={(e) => setName(e.target.value)} className={errors['contact.name'] ? 'invalid' : ''} autoComplete="name" />
                  {errors['contact.name'] && <span className="form-error">{errors['contact.name']}</span>}
                </label>
                <label>
                  Telefon
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+994 50 123 45 67" className={errors['contact.phone'] ? 'invalid' : ''} autoComplete="tel" />
                  {errors['contact.phone'] && <span className="form-error">{errors['contact.phone']}</span>}
                </label>
                <label>
                  E-poçt (təsdiq bildirişi üçün)
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                  {errors['contact.email'] && <span className="form-error">{errors['contact.email']}</span>}
                </label>
              </div>
              <h3>Səyahətçilər</h3>
              <div className="form-columns">
                {Array.from({ length: count }, (_, i) => (
                  <label key={i}>
                    {i + 1}. səyahətçinin adı {paxLabel(i)}
                    <input value={people[i] ?? (i === 0 ? name : '')} onChange={(e) => { const next = [...people]; next[i] = e.target.value; setPeople(next); }} />
                  </label>
                ))}
              </div>
              <label className="wide" style={{ display: 'grid', gap: 6, marginTop: 14 }}>
                Şirkətə qeyd (istəyə görə)
                <textarea rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Xüsusi istəklər, yola düşmə yeri və s." />
              </label>
              <div className="flow-actions">
                <button type="button" className="outline" onClick={() => setStep(0)}><ArrowLeft size={17} /> Geri</button>
                <button className="primary">Yekun baxış <ArrowRight size={17} /></button>
              </div>
            </form>
          )}

          {step === 2 && (
            <>
              <h2>Sorğunu yoxla</h2>
              <p>Məlumatları yoxladıqdan sonra sorğunu göndərin.</p>
              <div className="review-list">
                <div><span>Gediş tarixi</span><strong>{departure?.departureDate ? dateLong(departure.departureDate) : sel.wantedDate ? dateLong(sel.wantedDate) : 'Şirkətlə razılaşdırılacaq'}</strong></div>
                {departure?.departureDate === null && sel.wantedEndDate && <div><span>Qayıdış tarixi</span><strong>{dateLong(sel.wantedEndDate)}</strong></div>}
                <div><span>Səyahətçilər</span><strong>{paxText(sel.adults, sel.children, sel.infants)}</strong></div>
                {room && <div><span>{room.stars ? 'Otel' : 'Otaq'}</span><strong>{room.name}</strong></div>}
                <div><span>Əlaqə</span><strong>{name}<br />{phone}{email ? <><br />{email}</> : null}</strong></div>
                <div><span>Səyahətçilərin adları</span><strong>{Array.from({ length: count }, (_, i) => (people[i] ?? (i === 0 ? name : '')) || `${i + 1}. səyahətçi`).join(', ')}</strong></div>
              </div>
              <label className="flow-consent">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> Məlumatların seçilmiş şirkətlə paylaşılması və <Link to="/legal/terms" target="_blank" style={{ textDecoration: 'underline' }}>istifadə şərtləri</Link> ilə razıyam.
              </label>
              <Notice>Ödəniş yoxdur. Şirkət sorğunu təsdiqləyənə qədər rezervasiya qəti deyil.</Notice>
              {failure && <p className="flow-error" role="alert">{failure}</p>}
              {Object.keys(errors).length > 0 && !failure && <p className="flow-error" role="alert">Məlumatları yoxlayın: {Object.values(errors).join('. ')}</p>}
              <div className="flow-actions">
                <button className="outline" onClick={() => setStep(1)}><ArrowLeft size={17} /> Geri</button>
                <button className="primary" disabled={!consent || send.isPending} onClick={() => { setErrors({}); setFailure(null); send.mutate(); }}>
                  {send.isPending ? 'Göndərilir...' : 'Sorğunu göndər'}
                </button>
              </div>
            </>
          )}
        </div>

        <aside className="booking-summary">
          {photo && <img className="summary-photo" src={fileUrl(photo) ?? ''} alt="" />}
          <h2>{tour.title}</h2>
          <p><MapPin size={16} />{tour.city ? `${tour.city}, ${tour.country}` : tour.country}</p>
          <p><CalendarDays size={16} />{departure?.departureDate ? dateLong(departure.departureDate) : sel.wantedDate ? dateLong(sel.wantedDate) + (sel.wantedEndDate ? ' – ' + dateLong(sel.wantedEndDate) : '') : 'Tarix razılaşma ilə'}</p>
          <p><Users size={16} />{paxText(sel.adults, sel.children, sel.infants)}</p>
          {room && <p><BedDouble size={16} />{room.name}{room.stars ? <Stars count={room.stars} /> : null}</p>}
          <PriceBreakdown quote={quote} loading={loading} error={quoteError} />
        </aside>
      </div>
    </main>
  );
}

export function BookingPage() {
  const { slug = '' } = useParams();
  useTitle('Rezervasiya sorğusu');
  const { status, me } = useAuth();
  const tour = useQuery({ queryKey: ['tour', slug], queryFn: () => api.get<TourDetailData>(`${P}/tours/${slug}`) });
  // no guest checkout: sign in first, the tour and the choices (kept in the session) stay as they are
  if (status === 'anonymous') return <SignInGate title="Rezervasiya sorğusu" text="Rezervasiya üçün daxil ol və ya hesab yarat. Seçimlərin saxlanılıb." />;
  if (status === 'loading') return <main className="shell page-content flow-page"><Skeleton style={{ height: 320 }} /></main>;
  if (me && !me.user.emailVerified) return <main className="shell page-content"><ConfirmEmail /></main>;
  if (tour.isLoading) return <main className="shell page-content flow-page"><Skeleton style={{ height: 320 }} /></main>;
  if (isApiError(tour.error) && tour.error.status === 404) return <main className="shell page-content"><Empty image="error-404" title="Tur tapılmadı" copy="Rezervasiya üçün turlardan birini seçin." to="/tours" action="Turlara bax" /></main>;
  if (tour.isError || !tour.data) return <main className="shell page-content"><ErrorBox message={errorMessage(tour.error)} onRetry={() => void tour.refetch()} /></main>;
  if (!tour.data.departures.some((d) => d.available > 0)) return <main className="shell page-content"><Empty image="empty-search" title="Boş yer yoxdur" copy="Bu tur üçün hazırda rezervasiya qəbul edilmir." to={`/tours/${slug}`} action="Tura qayıt" /></main>;
  return <Flow key={tour.data.id} tour={tour.data} />;
}

export function BookingSuccessPage() {
  useTitle('Sorğu göndərildi');
  let c: BookingConfirmation | null = null;
  try {
    c = JSON.parse(sessionStorage.getItem(LAST) ?? 'null') as BookingConfirmation | null;
  } catch {
    c = null;
  }
  if (!c) return <main className="shell page-content"><Empty image="booking-success" title="Sorğunuz qəbul edildi" copy="Rezervasiyanın vəziyyətini hesabınızda izləyə bilərsiniz." to="/account" action="Hesabıma keç" /></main>;
  return (
    <main className="shell page-content flow-page">
      <div className="flow-success">
        <img src="/illustrations/booking-success.webp" alt="" />
        <h1>Sorğunuz göndərildi</h1>
        <p>{c.message ?? 'Şirkət məlumatları yoxlayıb sizinlə əlaqə saxlayacaq.'}</p>
        <div className="review-list" style={{ textAlign: 'left', maxWidth: 520, margin: '18px auto' }}>
          <div><span>Rezervasiya kodu</span><strong style={{ fontSize: 20 }}>{c.code}</strong></div>
          <div><span>Xidmət</span><strong>{c.serviceTitle}</strong></div>
          {c.serviceDate && <div><span>Tarix</span><strong>{dateLong(c.serviceDate)}</strong></div>}
          <div><span>Ümumi məbləğ</span><strong>{money(c.total, c.currency)}</strong></div>
          <div><span>Şirkət</span><strong>{c.company.name}{c.company.phone ? <><br />{c.company.phone}</> : null}</strong></div>
          {c.holdExpiresAt && <div><span>Şirkət cavab verməlidir</span><strong>{dateTime(c.holdExpiresAt)}</strong></div>}
        </div>
        <Notice>Ödəniş baş verməyib. Yer yalnız şirkət sorğunu təsdiqlədikdən sonra sizə ayrılır. Vəziyyəti hesabınızda izləyə bilərsiniz.</Notice>
        <div className="flow-actions">
          <Link to="/tours" className="primary">Turlara qayıt</Link>
          <Link to="/account" className="outline">Rezervasiyalarım</Link>
        </div>
      </div>
    </main>
  );
}
