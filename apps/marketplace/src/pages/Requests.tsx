import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Facts } from '../components/Facts';
import { EMAIL_HINT, emailIssue, errorMessage, isApiError } from '@aztrip/api';
import { ArrowRight, BedDouble, Building2, Check, Clock, Download, ShieldCheck, Hash, CircleDot, Users, CalendarDays, Wallet } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { SignInGate } from '../components/AuthDialog';
import { ConfirmEmail } from '../components/ConfirmEmail';
import { Crumb, Dialog, Empty, ErrorBox, Notice, Skeleton, useTitle } from '../components/ui';
import { API_BASE, api, ME, P } from '../lib/api';
import { fieldErrors, phoneIssue } from '../lib/form';
import { BOOKING_STATUS, PAYMENT_STATUS, REQUEST_STATUS, dateLong, dateTime, money, paxText } from '../lib/format';
import { MEAL_OPTIONS } from '../lib/format';
import { useCategories } from '../lib/queries';
import { MAX_PARTY } from '../lib/selection';
import type { RequesterView, TrackingView, TravelRequestCreated } from '../lib/types';

// ------------------------------------------------------------------ travel request form
export function TravelRequestPage() {
  const { status, me } = useAuth();
  // requests need an account, like bookings
  if (status === 'anonymous') return <SignInGate title="Səyahət sorğusu" text="Sorğu göndərmək üçün daxil ol və ya hesab yarat." />;
  if (status === 'loading') return <main className="shell page-content"><Skeleton style={{ height: 320 }} /></main>;
  if (me && !me.user.emailVerified) return <main className="shell page-content"><ConfirmEmail /></main>;
  return <TravelRequestForm />;
}

function TravelRequestForm() {
  useTitle('Səyahət sorğusu');
  const nav = useNavigate();
  const { me } = useAuth();
  const [sp] = useSearchParams();
  const categories = useCategories();
  const [f, setF] = useState({
    categoryId: '', destinationText: '', originText: 'Bakı', dateFrom: '', dateTo: '', flexibleDays: '0', adults: '2', children: '0', infants: '0', budgetMax: '', hotelStarsMin: '', mealPlan: '', notes: '',
    contactName: me?.user.fullName ?? '', contactPhone: me?.user.phone ?? '', contactEmail: me?.user.email ?? '',
  });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const code = sp.get('category');
  const categoryId = f.categoryId || categories.data?.find((c) => c.code === code)?.id || '';
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const create = useMutation({
    mutationFn: () =>
      api.post<TravelRequestCreated>(`${P}/travel-requests`, {
        categoryId, destinationText: f.destinationText.trim(), originText: f.originText.trim() || undefined, dateFrom: f.dateFrom || undefined, dateTo: f.dateTo || undefined,
        flexibleDays: Number(f.flexibleDays) || undefined, adults: Number(f.adults), children: Number(f.children || 0), infants: Number(f.infants || 0), budgetMax: f.budgetMax ? Number(f.budgetMax) : undefined, currency: 'AZN',
        hotelStarsMin: f.hotelStarsMin ? Number(f.hotelStarsMin) : undefined, mealPlan: f.mealPlan || undefined, notes: f.notes.trim() || undefined,
        contactName: f.contactName.trim(), contactPhone: f.contactPhone.trim(), contactEmail: f.contactEmail.trim() || undefined, consentShare: consent,
      }),
    onSuccess: (r) => nav(`/requests/${r.accessToken}`, { state: { notified: r.companiesNotified, code: r.code } }),
    onError: (e) => setErrors(fieldErrors(e)),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    const local: Record<string, string> = {};
    if (!categoryId) local.categoryId = 'Kateqoriya seçin';
    if (!f.destinationText.trim()) local.destinationText = 'İstiqamət tələb olunur';
    if (!f.contactName.trim()) local.contactName = 'Ad tələb olunur';
    if (!f.contactPhone.trim()) local.contactPhone = 'Telefon tələb olunur';
    else if (phoneIssue(f.contactPhone)) local.contactPhone = 'Telefon nömrəsi düzgün deyil';
    if (emailIssue(f.contactEmail)) local.contactEmail = EMAIL_HINT;
    if (f.dateFrom && f.dateTo && f.dateTo < f.dateFrom) local.dateTo = 'Qayıdış gediş tarixindən əvvəl ola bilməz';
    const count = (v: string) => (/^\d+$/.test(v.trim()) ? Number(v) : NaN);
    const adults = count(f.adults);
    const children = count(f.children || '0');
    const infants = count(f.infants || '0');
    if (!(adults >= 1)) local.adults = 'Ən azı 1 böyük olmalıdır';
    if (Number.isNaN(children)) local.children = 'Tam ədəd yazın';
    if (Number.isNaN(infants)) local.infants = 'Tam ədəd yazın';
    else if (infants > adults) local.infants = 'Körpə sayı böyüklərin sayından çox ola bilməz';
    if (adults + children + infants > MAX_PARTY) local.adults = `Bir sorğuda ən çox ${MAX_PARTY} nəfər ola bilər`;
    if (!consent) local.consentShare = 'Davam etmək üçün razılığı təsdiqləyin';
    setErrors(local);
    if (Object.keys(local).length === 0) create.mutate();
  }
  const err = (k: string) => errors[k] && <span className="form-error">{errors[k]}</span>;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <main className="shell page-content request-flow">
      <Crumb items={[['Səyahət sorğusu']]} />
      <div className="request-heading">
        <div>
          <h1>Səyahətini birlikdə planlayaq</h1>
          <p>İstəklərini paylaş, uyğun təklifləri müqayisə et və özün üçün ən yaxşı variantı seç.</p>
        </div>
        <img src="/illustrations/travel-request.webp" alt="" />
      </div>
      <div className="request-layout">
        <form className="flow-card request-fields" onSubmit={submit} noValidate>
          <h2>Səyahət məlumatları</h2>
          <p>Planınla bağlı əsas məlumatları əlavə et.</p>
          <div className="form-columns">
            <label>Kateqoriya
              <select value={categoryId} onChange={set('categoryId')}>
                <option value="">Kateqoriya seçin</option>
                {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.nameAz}</option>)}
              </select>{err('categoryId')}
            </label>
            <label>İstiqamət<input placeholder="Ölkə və ya şəhər" value={f.destinationText} onChange={set('destinationText')} />{err('destinationText')}</label>
            <label>Çıxış məntəqəsi<input placeholder="Məsələn, Bakı" value={f.originText} onChange={set('originText')} /></label>
            <label>Gediş tarixi<input type="date" min={today} value={f.dateFrom} onChange={set('dateFrom')} /></label>
            <label>Qayıdış tarixi<input type="date" min={f.dateFrom || today} value={f.dateTo} onChange={set('dateTo')} />{err('dateTo')}</label>
            <label>Tarixlər nə qədər çevikdir?
              <select value={f.flexibleDays} onChange={set('flexibleDays')}>
                <option value="0">Dəqiq tarixlər</option><option value="3">1–3 gün çevik</option><option value="7">Tam çevik</option>
              </select>
            </label>
            <label>Böyük sayı<input type="number" min="1" max={MAX_PARTY} step="1" value={f.adults} onChange={set('adults')} />{err('adults')}</label>
            <label>Uşaq sayı (2–11 yaş)<input type="number" min="0" max={MAX_PARTY - 1} step="1" value={f.children} onChange={set('children')} />{err('children')}</label>
            <label>Körpə sayı (0–1 yaş)<input type="number" min="0" max={MAX_PARTY - 1} step="1" value={f.infants} onChange={set('infants')} />{err('infants')}</label>
            <label>Təxmini büdcə (₼)<input type="number" min="0" placeholder="Məbləğ" value={f.budgetMax} onChange={set('budgetMax')} /></label>
            <label>Otel kateqoriyası
              <select value={f.hotelStarsMin} onChange={set('hotelStarsMin')}><option value="">Fərqi yoxdur</option>{[3, 4, 5].map((n) => <option key={n} value={n}>{n} ulduz və yuxarı</option>)}</select>
            </label>
            <label>Qidalanma
              <select value={f.mealPlan} onChange={set('mealPlan')}><option value="">Fərqi yoxdur</option>{MEAL_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </label>
            <label className="wide">Əlavə istəklər<textarea placeholder="Səyahətinizlə bağlı qeydlər" value={f.notes} onChange={set('notes')} maxLength={2000} /></label>
          </div>
          <h2>Əlaqə məlumatları</h2>
          <div className="form-columns">
            <label>Ad və soyad<input value={f.contactName} onChange={set('contactName')} autoComplete="name" />{err('contactName')}</label>
            <label>Telefon<input type="tel" placeholder="+994" value={f.contactPhone} onChange={set('contactPhone')} autoComplete="tel" />{err('contactPhone')}</label>
            <label>E-poçt<input type="email" value={f.contactEmail} onChange={set('contactEmail')} autoComplete="email" />{err('contactEmail')}</label>
          </div>
          <label className="flow-consent"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> Tələblərimin anonim şəkildə uyğun şirkətlərə göstərilməsinə razıyam.</label>
          {err('consentShare')}
          {create.isError && !Object.keys(errors).length && <p role="alert" className="flow-error">{errorMessage(create.error)}</p>}
          <p className="flow-note">Əlaqə məlumatlarınız yalnız təklifini seçdiyiniz şirkətlə paylaşılır.</p>
          <button className="primary" disabled={create.isPending}>{create.isPending ? 'Göndərilir...' : <>Sorğunu göndər <ArrowRight size={17} /></>}</button>
        </form>
        <aside className="request-help">
          <ShieldCheck size={24} />
          <h3>Məlumatlarına nəzarət səndədir</h3>
          <p>Şirkətlər əvvəlcə anonim tələbləri görür. Əlaqə məlumatları yalnız seçdiyin şirkətlə paylaşılır.</p>
          <div><strong>1</strong><span>Tələblərini daxil et</span></div>
          <div><strong>2</strong><span>Gələn təklifləri müqayisə et</span></div>
          <div><strong>3</strong><span>Sənə uyğun variantı seç</span></div>
        </aside>
      </div>
    </main>
  );
}

// ------------------------------------------------------------------ offers of one request (guest link or account)
export function RequestOffersPage({ account }: { account?: boolean }) {
  const { status } = useAuth();
  if (status === 'anonymous') return <SignInGate title="Sorğunun təklifləri" text="Təklifləri görmək üçün hesabına daxil ol." />;
  if (status === 'loading') return <main className="shell page-content"><Skeleton style={{ height: 320 }} /></main>;
  return <RequestOffers account={account} />;
}

function RequestOffers({ account }: { account?: boolean }) {
  const { token = '', id = '' } = useParams();
  const key = account ? id : token;
  const base = account ? `${ME}/travel-requests/${id}` : `${P}/travel-requests/${token}`;
  const qc = useQueryClient();
  const [table, setTable] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const q = useQuery({ queryKey: ['request', key], queryFn: () => api.get<RequesterView>(base), refetchInterval: (query) => (query.state.data && ['OPEN', 'OFFERS_RECEIVED'].includes(query.state.data.request.status) ? 30_000 : false), retry: (n, e) => (isApiError(e) && e.status < 500 ? false : n < 2) });
  useTitle(q.data ? `Sorğu ${q.data.request.code}` : 'Sorğu');
  const select = useMutation({ mutationFn: (offerId: string) => api.post(`${base}/offers/${offerId}/select`), onSuccess: () => { setPick(null); void qc.invalidateQueries({ queryKey: ['request', key] }); } });
  const close = useMutation({ mutationFn: () => api.post(`${base}/close`), onSuccess: () => void qc.invalidateQueries({ queryKey: ['request', key] }) });

  if (isApiError(q.error) && q.error.status === 404) return <main className="shell page-content"><Empty image="error-404" title="Sorğu tapılmadı" copy="Ünvan düzgün deyil və ya sorğu silinib." to="/travel-request" action="Yeni sorğu yarat" /></main>;
  if (q.isError) return <main className="shell page-content"><ErrorBox message={errorMessage(q.error)} onRetry={() => void q.refetch()} /></main>;
  if (!q.data) return <main className="shell page-content"><Skeleton style={{ height: 260 }} /></main>;
  const { request: r, offers } = q.data;
  const open = ['OPEN', 'OFFERS_RECEIVED'].includes(r.status);
  const chosen = offers.find((o) => o.id === q.data!.selectedOfferId);
  return (
    <main className="shell page-content request-flow">
      <Crumb items={[['Səyahət sorğusu', '/travel-request'], [r.code]]} />
      <div className="offers-heading">
        <div>
          <h1>{r.destination ? `${r.destination}: ` : ''}{r.category}</h1>
          <p><Facts items={[[Hash, r.code], [CircleDot, REQUEST_STATUS[r.status] ?? r.status], [Users, paxText(r.adults, r.children, r.infants)], [CalendarDays, r.dateFrom ? `${dateLong(r.dateFrom)}${r.dateTo ? ` – ${dateLong(r.dateTo)}` : ''}` : ''], [Wallet, r.budgetMax ? `büdcə ${money(r.budgetMax, r.currency ?? 'AZN')}` : '']]} /></p>
        </div>
        {offers.length > 1 && <button className="outline" onClick={() => setTable(!table)}>{table ? 'Kart görünüşü' : 'Cədvəldə müqayisə et'}</button>}
      </div>

      {chosen && (
        <div className="selected-offer">
          <Check size={22} />
          <div>
            <strong>Təklif seçildi: {chosen.companyName}</strong>
            <p>Əlaqə məlumatlarınız yalnız bu şirkətlə paylaşıldı. Şirkət sizinlə əlaqə saxlayacaq.{q.data.bookingId ? ' Rezervasiya sorğunuz yaradıldı.' : ''}</p>
          </div>
        </div>
      )}

      {offers.length === 0 ? (
        <div className="inline-message">
          <strong>{open ? 'Təkliflər gözlənilir' : REQUEST_STATUS[r.status]}</strong>
          <p>{open ? 'Sorğunuz uyğun şirkətlərə göndərilib. Təkliflər gəldikcə burada görünəcək; bu səhifənin ünvanını saxlayın.' : 'Bu sorğu üzrə təklif gəlməyib.'}</p>
        </div>
      ) : table ? (
        <div className="compare-scroll">
          <table className="compare-table offer-table">
            <thead><tr><th>Şərtlər</th>{offers.map((o) => <th key={o.id}>{o.companyName}<br />{o.title}</th>)}</tr></thead>
            <tbody>
              {([['Qiymət', (o) => money(o.price, o.currency)], ['Gecə', (o) => (o.nights != null ? String(o.nights) : '')], ['Otel', (o) => o.hotelName ?? ''], ['Daxildir', (o) => o.inclusions ?? ''], ['Etibarlıdır', (o) => dateLong(o.validUntil)]] as [string, (o: RequesterView['offers'][number]) => string][]).map(([label, fn]) => (
                <tr key={label}><th>{label}</th>{offers.map((o) => <td key={o.id}>{fn(o)}</td>)}</tr>
              ))}
              {open && <tr><th>Seçim</th>{offers.map((o) => <td key={o.id}><button className="outline" onClick={() => setPick(o.id)}>Bu təklifi seç</button></td>)}</tr>}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="offers-grid">
          {offers.map((o) => (
            <article key={o.id} className={'offer-option ' + (o.id === q.data!.selectedOfferId ? 'selected' : '')}>
              <div className="offer-top"><div><span>{o.companyName}</span><h2>{o.title}</h2></div><Building2 size={22} /></div>
              <div className="offer-price">{money(o.price, o.currency)} <small>ümumi</small></div>
              <div className="offer-spec">
                {o.nights != null && <p><Clock size={16} />{o.nights} gecə</p>}
                {o.hotelName && <p><BedDouble size={16} />{o.hotelName}</p>}
                {o.inclusions && <p><Check size={16} />{o.inclusions}</p>}
                {o.description && <p>{o.description}</p>}
                {o.validUntil && <p className="help-line">Etibarlıdır: {dateLong(o.validUntil)}</p>}
              </div>
              {open && <button className="primary full" onClick={() => setPick(o.id)}>Təklifi seç</button>}
            </article>
          ))}
        </div>
      )}
      <Notice>Təklifin seçilməsi ödəniş deyil. Detalları və ödənişi seçdiyiniz şirkətlə dəqiqləşdirirsiniz.</Notice>
      {open && <div className="inline-actions"><button className="text-button" onClick={() => close.mutate()} disabled={close.isPending}>Sorğunu bağla</button></div>}

      <Dialog open={pick !== null} onClose={() => setPick(null)} title="Təklif seçilsin?" actions={<><button className="text-button" onClick={() => setPick(null)}>Geri</button><button className="primary" disabled={select.isPending} onClick={() => pick && select.mutate(pick)}>{select.isPending ? 'Göndərilir...' : 'Seç və əlaqəni paylaş'}</button></>}>
        <div className="filter-body">
          <p>Seçdiyiniz təklifi verən şirkətlə ad, telefon və e-poçtunuz paylaşılacaq. Digər şirkətlər əlaqə məlumatlarınızı görməyəcək.</p>
          {select.isError && <p className="flow-error" role="alert">{errorMessage(select.error)}</p>}
        </div>
      </Dialog>
    </main>
  );
}

// ------------------------------------------------------------------ a company's own offer (quotation link)
interface PublicOffer {
  code: string; title: string; status: string; currency: string; notes: string | null; terms: string | null; validUntil: string | null; expired: boolean; decided: boolean; selectedOptionId: string | null; customerName: string | null;
  options: { id: string; title: string; description: string | null; duration: string | null; startDate: string | null; endDate: string | null; travelers: number | null; recommended: boolean; total: number; inclusions?: string[] }[];
  brand: { name: string; phone: string | null; email: string | null };
}

export function OfferPage() {
  const { token = '' } = useParams();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['offer', token], queryFn: () => api.get<PublicOffer>(`${P}/offers/${token}`), retry: false });
  const [option, setOption] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [reject, setReject] = useState(false);
  const decide = useMutation({
    mutationFn: (accept: boolean) => api.post(`${P}/offers/${token}/${accept ? 'accept' : 'reject'}`, { optionId: accept ? option ?? undefined : undefined, note: note.trim() || undefined }),
    onSuccess: () => { setReject(false); void qc.invalidateQueries({ queryKey: ['offer', token] }); },
  });
  useTitle(q.data?.title);
  if (isApiError(q.error) && q.error.status === 404) return <main className="shell page-content"><Empty image="error-404" title="Təklif tapılmadı" copy="Keçid düzgün deyil və ya təklif geri çəkilib." to="/" action="Ana səhifə" /></main>;
  if (q.isError) return <main className="shell page-content"><ErrorBox message={errorMessage(q.error)} onRetry={() => void q.refetch()} /></main>;
  if (!q.data) return <main className="shell page-content"><Skeleton style={{ height: 240 }} /></main>;
  const o = q.data;
  const locked = o.decided || o.expired;
  return (
    <main className="shell page-content">
      <Crumb items={[['Səyahət təklifi']]} />
      <div className="extra-heading"><h1>{o.title}</h1><p><Facts items={[[Building2, o.brand.name], [Hash, o.code]]} /></p>{o.customerName && <p>Hörmətli {o.customerName}, sizin üçün hazırlanmış təklif.</p>}</div>
      <div className="inline-actions" style={{ marginBottom: 20 }}><a className="outline" href={`${API_BASE}${P}/offers/${token}/pdf`} rel="noopener"><Download size={16} />Təklifi PDF kimi yüklə</a></div>
      {o.notes && <p style={{ marginBottom: 14 }}>{o.notes}</p>}
      <div className="offers-grid">
        {o.options.map((x) => (
          <article key={x.id} className={'offer-option ' + (o.selectedOptionId === x.id || option === x.id ? 'selected' : '')}>
            <div className="offer-top"><div><span>{x.recommended ? 'Tövsiyə olunan' : 'Variant'}</span><h2>{x.title}</h2></div></div>
            <div className="offer-price">{money(x.total, o.currency)}</div>
            <div className="offer-spec">
              {x.duration && <p><Clock size={16} />{x.duration}</p>}
              {x.startDate && <p>{dateLong(x.startDate)}{x.endDate ? ` – ${dateLong(x.endDate)}` : ''}</p>}
              {x.travelers != null && <p>{x.travelers} nəfər</p>}
              {x.inclusions && x.inclusions.length > 0 && <p><Check size={16} />{x.inclusions.join(', ')}</p>}
              {x.description && <p>{x.description}</p>}
            </div>
            {!locked && <button className={option === x.id ? 'outline full' : 'primary full'} onClick={() => setOption(x.id)}>{option === x.id ? 'Seçilib' : 'Bu variantı seç'}</button>}
          </article>
        ))}
      </div>
      {o.terms && <p className="help-line" style={{ marginTop: 14 }}>{o.terms}</p>}
      {o.decided ? <div className="inline-message"><strong>Qərarınız qeydə alınıb</strong><p>{o.status === 'ACCEPTED' || o.status === 'CONVERTED' ? 'Təklifi qəbul etdiniz. Şirkət sizinlə əlaqə saxlayacaq.' : 'Təklifdən imtina etdiniz.'}</p></div> : o.expired ? <div className="inline-message"><strong>Təklifin müddəti bitib</strong><p>Yeni təklif üçün {o.brand.name} ilə əlaqə saxlayın{o.brand.phone ? `: ${o.brand.phone}` : ''}.</p></div> : (
        <div className="inline-actions">
          <button className="primary" disabled={!option || decide.isPending} onClick={() => decide.mutate(true)}>Təklifi qəbul et</button>
          <button className="outline" onClick={() => setReject(true)}>İmtina et</button>
        </div>
      )}
      <Notice>Təklifin qəbulu ödəniş və ya avtomatik rezervasiya təsdiqi deyil.</Notice>
      {decide.isError && <p className="flow-error" role="alert">{errorMessage(decide.error)}</p>}
      <Dialog open={reject} onClose={() => setReject(false)} title="Təklifdən imtina" actions={<><button className="text-button" onClick={() => setReject(false)}>Geri</button><button className="primary" onClick={() => decide.mutate(false)}>İmtina et</button></>}>
        <div className="filter-body"><label>Səbəb (istəyə görə)<textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></label></div>
      </Dialog>
    </main>
  );
}

// ------------------------------------------------------------------ booking status (guest lookup and account)
export function BookingStatus({ b, onCancel }: { b: TrackingView; onCancel?: (reason: string) => Promise<void> }) {
  const [dlg, setDlg] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const tone = ['CONFIRMED', 'COMPLETED'].includes(b.status) ? 'good' : ['CANCELLED', 'REJECTED', 'EXPIRED'].includes(b.status) ? 'bad' : 'warn';
  // not confirmed yet: the customer withdraws it themselves; once confirmed they can only ask the company
  const unconfirmed = b.status === 'NEW' || b.status === 'PENDING_CONFIRMATION';
  const confirmed = b.status === 'CONFIRMED' || b.status === 'IN_PROGRESS';
  const canCancel = onCancel && (unconfirmed || (confirmed && !b.cancellationRequested));
  const cancelLabel = unconfirmed ? 'Sorğunu ləğv et' : 'Ləğv sorğusu göndər';
  return (
    <div className="flow-card">
      <p className="flow-kicker">Rezervasiya {b.code}</p>
      <h2 style={{ margin: '4px 0 8px' }}>{b.serviceTitle}</h2>
      <span className={`pill ${tone}`}>{BOOKING_STATUS[b.status] ?? b.status}</span>{' '}
      <span className="pill">{PAYMENT_STATUS[b.paymentStatus] ?? b.paymentStatus}</span>
      {b.cancellationRequested && confirmed && <span className="pill warn" style={{ marginLeft: 6 }}>Ləğv sorğusu göndərilib</span>}
      {b.reason && <p className="flow-reason"><strong>Səbəb:</strong> {b.reason}</p>}
      {b.message && <p style={{ marginTop: 10 }}>{b.message}</p>}
      <div className="review-list" style={{ marginTop: 16 }}>
        {b.serviceDate && <div><span>Tarix</span><strong>{dateLong(b.serviceDate)}{b.serviceEndDate && b.serviceEndDate !== b.serviceDate ? ` – ${dateLong(b.serviceEndDate)}` : ''}</strong></div>}
        <div><span>Səyahətçilər</span><strong>{paxText(b.adults, b.children, b.infants)}</strong></div>
        <div><span>Cəmi</span><strong>{money(b.total, b.currency)}</strong></div>
        <div><span>Ödənilib</span><strong>{money(b.paid, b.currency)}{b.outstanding > 0 ? ` (qalıq ${money(b.outstanding, b.currency)})` : ''}</strong></div>
        <div><span>Şirkət</span><strong>{b.company.name}{b.company.phone ? <><br />{b.company.phone}</> : null}{b.company.email ? <><br />{b.company.email}</> : null}</strong></div>
        {b.holdExpiresAt && b.status === 'NEW' && <div><span>Şirkət cavabı üçün son vaxt</span><strong>{dateTime(b.holdExpiresAt)}</strong></div>}
      </div>
      {b.timeline.length > 0 && (
        <>
          <h3 style={{ marginTop: 18 }}>Gedişat</h3>
          <ul className="timeline">
            {b.timeline.map((e) => <li key={e.id}><div><strong>{e.toStatus ? (BOOKING_STATUS[e.toStatus] ?? e.toStatus) : (e.body ?? e.kind)}</strong><small>{dateTime(e.createdAt)}</small></div></li>)}
          </ul>
        </>
      )}
      {canCancel && <div className="inline-actions"><button className="outline" onClick={() => setDlg(true)}>{cancelLabel}</button></div>}
      <Dialog open={dlg} onClose={() => setDlg(false)} title={unconfirmed ? 'Sorğunu ləğv et' : 'Ləğv sorğusu'} actions={<><button className="text-button" onClick={() => setDlg(false)}>Geri</button><button className="primary" disabled={busy} onClick={async () => { setBusy(true); setErr(null); try { await onCancel!(reason.trim()); setDlg(false); } catch (e) { setErr(errorMessage(e)); } finally { setBusy(false); } }}>{unconfirmed ? 'Ləğv et' : 'Göndər'}</button></>}>
        <div className="filter-body">
          <p>{unconfirmed ? 'Şirkət hələ təsdiqləməyib, ona görə sorğu dərhal ləğv olunacaq.' : 'Ləğv sorğusu şirkətə göndərilir; geri qaytarma şirkətin ləğv şərtlərinə uyğun həll olunur.'}</p>
          <label>Səbəb (istəyə görə)<textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
          {err && <p className="flow-error" role="alert">{err}</p>}
        </div>
      </Dialog>
    </div>
  );
}

export function AccountBookingPage() {
  const { status } = useAuth();
  if (status === 'anonymous') return <SignInGate title="Rezervasiya" text="Rezervasiyanı görmək üçün hesabına daxil ol." />;
  if (status === 'loading') return <main className="shell page-content"><Skeleton style={{ height: 240 }} /></main>;
  return <AccountBooking />;
}

function AccountBooking() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['me', 'booking', id], queryFn: () => api.get<TrackingView>(`${ME}/bookings/${id}`), retry: false });
  useTitle(q.data?.serviceTitle);
  return (
    <main className="shell page-content">
      <Crumb items={[['Hesabım', '/account'], [q.data?.code ?? 'Rezervasiya']]} />
      {q.isError ? <ErrorBox message={errorMessage(q.error)} onRetry={() => void q.refetch()} /> : !q.data ? <Skeleton style={{ height: 240 }} /> : (
        <BookingStatus b={q.data} onCancel={async (reason) => { await api.post(`${ME}/bookings/${id}/cancel-request`, { reason: reason || undefined }); await qc.invalidateQueries({ queryKey: ['me'] }); }} />
      )}
      <div className="inline-actions"><Link className="text-button" to="/account">Hesaba qayıt</Link></div>
    </main>
  );
}
