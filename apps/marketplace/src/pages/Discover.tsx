import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { errorMessage, isApiError } from '@aztrip/api';
import { ArrowRight, Building2, Check, MapPin, Plus, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { TourGrid, TourGridSkeleton } from '../components/TourCard';
import { Crumb, Empty, ErrorBox, Photo, Skeleton, useTitle } from '../components/ui';
import { api, fileUrl, P } from '../lib/api';
import { MAX_COMPARE, useCompare } from '../lib/compare';
import { dateLong, duration, mealLabel, money, placeLabel } from '../lib/format';
import { SERVICES, useCityCovers } from '../lib/queries';
import type { CompanyCard, CompanyProfile, Destination, Page, TourCardData, TourDetailData } from '../lib/types';

export function DestinationsPage() {
  useTitle('İstiqamətlər');
  const list = useQuery({ queryKey: ['destinations'], queryFn: () => api.get<Page<Destination>>(`${P}/destinations`, { size: 50 }) });
  const covers = useCityCovers().data;
  return (
    <main className="shell page-content">
      <Crumb items={[['İstiqamətlər']]} />
      <div className="extra-heading"><h1>Hara səyahət etmək istəyirsən?</h1><p>Yeni yerlər kəşf et və səyahət planına uyğun turları tap.</p></div>
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : list.isLoading ? <Skeleton style={{ height: 220 }} /> : (
        <div className="extra-grid destinations-cards">
          {list.data?.items.map((d) => (
            <Link to={`/destinations/${d.slug}`} className="extra-card destination-card" key={d.id}>
              <div className="destination-placeholder"><Photo fileId={covers?.[d.name]} category={d.country === 'Azərbaycan' ? 'Daxili turlar' : 'Xarici turlar'} /></div>
              <div>
                <span className="extra-note">{d.country}</span>
                <h2>{d.name}</h2>
                <p>{d.tours} tur{d.fromPriceAzn ? `, ${money(Math.round(d.fromPriceAzn))} başlayan qiymətlə` : ''}</p>
                <span className="extra-link">İstiqamətə bax <ArrowRight size={16} /></span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}

export function DestinationPage() {
  const { slug = '' } = useParams();
  const q = useQuery({ queryKey: ['destination', slug], queryFn: () => api.get<{ destination: Destination; tours: TourCardData[] }>(`${P}/destinations/${slug}`), retry: false });
  useTitle(q.data?.destination.name);
  if (isApiError(q.error) && q.error.status === 404) return <main className="shell page-content"><Empty image="error-404" title="İstiqamət tapılmadı" copy="Başqa istiqamətləri nəzərdən keçir." to="/destinations" action="İstiqamətlərə bax" /></main>;
  if (q.isError) return <main className="shell page-content"><ErrorBox message={errorMessage(q.error)} onRetry={() => void q.refetch()} /></main>;
  const d = q.data?.destination;
  return (
    <main className="shell page-content">
      <Crumb items={[['İstiqamətlər', '/destinations'], [d?.name ?? '']]} />
      {d && (
        <>
          <div className="extra-hero">
            <div>
              <span className="extra-note">{d.country}</span>
              <h1>{d.name} səyahətləri</h1>
              <p>{d.tours} tur{d.fromPriceAzn ? `, ${money(Math.round(d.fromPriceAzn))} başlayan qiymətlə` : ''}.</p>
              <Link className="primary" to={`/tours?q=${encodeURIComponent(d.name)}`}>Turlara bax</Link>
            </div>
            <img src={`/illustrations/category-${d.country === 'Azərbaycan' ? 'domestic' : 'international'}.webp`} alt="" />
          </div>
          <div className="extra-section">
            <h2>{d.name} üçün turlar</h2>
            <TourGrid items={q.data!.tours} />
          </div>
        </>
      )}
    </main>
  );
}

export function CompaniesPage() {
  useTitle('Şirkətlər');
  const list = useQuery({ queryKey: ['companies'], queryFn: () => api.get<Page<CompanyCard>>(`${P}/companies`, { size: 50 }) });
  return (
    <main className="shell page-content">
      <Crumb items={[['Şirkətlər']]} />
      <div className="extra-heading"><h1>Səyahət şirkətləri</h1><p>Təklifləri təqdim edən şirkətlərlə tanış ol.</p></div>
      {list.isError ? <ErrorBox message={errorMessage(list.error)} onRetry={() => void list.refetch()} /> : list.isLoading ? <Skeleton style={{ height: 120 }} /> : list.data?.items.length === 0 ? (
        <Empty image="empty-search" title="Şirkət tapılmadı" copy="Şirkətlər əlavə olunduqca burada görünəcək." />
      ) : (
        <div className="extra-grid">
          {list.data?.items.map((c) => (
            <div className="extra-card company-card" key={c.id}>
              <div className="company-avatar">{c.logoFileId ? <img src={fileUrl(c.logoFileId) ?? ''} alt="" width={48} height={48} style={{ objectFit: 'cover', borderRadius: 8 }} /> : <Building2 size={25} />}</div>
              <div>
                <h2>{c.brandName}</h2>
                <p>{c.description ?? `${c.activeTours} aktiv tur`}</p>
                <Link className="extra-link" to={`/companies/${c.slug}`}>Profilə bax <ArrowRight size={16} /></Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}

export function CompanyPage() {
  const { slug = '' } = useParams();
  const company = useQuery({ queryKey: ['company', slug], queryFn: () => api.get<CompanyProfile>(`${P}/companies/${slug}`), retry: false });
  const tours = useQuery({ queryKey: ['company-tours', company.data?.id], enabled: Boolean(company.data?.id), queryFn: () => api.get<Page<TourCardData>>(`${P}/tours`, { companyId: company.data!.id, size: 12 }) });
  useTitle(company.data?.brandName);
  if (isApiError(company.error) && company.error.status === 404) return <main className="shell page-content"><Empty image="error-404" title="Şirkət tapılmadı" copy="Şirkətlər siyahısına qayıdın." to="/companies" action="Şirkətlərə bax" /></main>;
  if (company.isError) return <main className="shell page-content"><ErrorBox message={errorMessage(company.error)} onRetry={() => void company.refetch()} /></main>;
  const c = company.data;
  return (
    <main className="shell page-content">
      <Crumb items={[['Şirkətlər', '/companies'], [c?.brandName ?? '']]} />
      {c ? (
        <>
          <div className="extra-card company-profile">
            <div className="company-avatar">{c.logoFileId ? <img src={fileUrl(c.logoFileId) ?? ''} alt="" width={64} height={64} style={{ objectFit: 'cover', borderRadius: 10 }} /> : <Building2 size={30} />}</div>
            <div>
              {c.verifiedSince && <span className="verified"><ShieldCheck size={14} /> Təsdiqlənmiş şirkət</span>}
              <h1>{c.brandName}</h1>
              <p>{c.description}</p>
              <div className="request-summary">
                {c.address && <span className="help-line">{c.address}</span>}
                {c.phone && <span className="help-line">Telefon: {c.phone}</span>}
                {c.email && <span className="help-line">E-poçt: {c.email}</span>}
                {c.website && <span className="help-line">{c.website}</span>}
              </div>
              <Link className="outline" to="/travel-request">Sorğu yarat</Link>
            </div>
          </div>
          <div className="extra-section">
            <h2>Şirkətin turları</h2>
            {tours.isLoading ? <TourGridSkeleton count={3} /> : tours.data && tours.data.items.length > 0 ? <TourGrid items={tours.data.items} /> : <p>Hazırda aktiv tur yoxdur.</p>}
          </div>
        </>
      ) : <Skeleton style={{ height: 160 }} />}
    </main>
  );
}

export function ServicePage() {
  const { slug = '' } = useParams();
  const s = SERVICES[slug];
  useTitle(s?.title);
  if (!s) return <main className="shell page-content"><Empty image="error-404" title="Xidmət tapılmadı" copy="Digər xidmətlər üçün ana səhifəyə qayıdın." to="/" action="Ana səhifə" /></main>;
  return (
    <main className="shell page-content">
      <Crumb items={[['Xidmətlər'], [s.title]]} />
      <div className="extra-hero">
        <div>
          <span className="extra-note">Sorğu əsasında xidmət</span>
          <h1>{s.title}</h1>
          <p>{s.copy}</p>
          <Link to={`/travel-request?category=${s.code}`} className="primary">Sorğu yarat <ArrowRight size={18} /></Link>
        </div>
        <img src={`/illustrations/category-${slug}.webp`} alt="" />
      </div>
      <div className="extra-section">
        <h2>Necə işləyir?</h2>
        <div className="steps-grid">
          <div><strong>İstəklərini paylaş</strong><p>İstiqamət, tarix və digər seçimlərini daxil et.</p></div>
          <div><strong>Təklifləri nəzərdən keçir</strong><p>Uyğun təkliflərin şərtlərini müqayisə et.</p></div>
          <div><strong>Sənin üçün uyğunu seç</strong><p>Seçdiyin şirkətlə detalları dəqiqləşdir.</p></div>
        </div>
      </div>
    </main>
  );
}

export function ComparePage() {
  useTitle('Müqayisə');
  const compare = useCompare();
  const [name, setName] = useState('');
  const choices = useInfiniteQuery({
    queryKey: ['compare-choices'], initialPageParam: 1,
    queryFn: ({ pageParam }) => api.get<Page<TourCardData>>(`${P}/tours`, { page: pageParam, size: 50 }),
    getNextPageParam: (l) => (l.hasNext ? l.page + 1 : undefined),
  });
  const all = choices.data?.pages.flatMap((p) => p.items) ?? [];
  const slugs = compare.slugs;
  const detail = useQuery({ queryKey: ['compare', slugs.join(',')], enabled: slugs.length >= 2, queryFn: () => api.get<TourDetailData[]>(`${P}/tours/compare`, { slugs }) });
  const shown = all.filter((t) => !name || `${t.title} ${t.city ?? ''} ${t.country}`.toLocaleLowerCase('az').includes(name.toLocaleLowerCase('az')));
  const rows: [string, (t: TourDetailData) => string][] = [
    ['İstiqamət', (t) => placeLabel(t.city, t.country)], ['Müddət', (t) => duration(t.durationDays, t.durationNights)], ['Növ', (t) => t.category],
    ['Ən yaxın tarix', (t) => dateLong(t.departures.find((d) => d.available > 0)?.departureDate)], ['Otel', (t) => (t.hotelName ? `${t.hotelName}${t.hotelStars ? `, ${t.hotelStars}★` : ''}` : 'Göstərilməyib')],
    ['Qidalanma', (t) => mealLabel(t.mealPlan)], ['Transfer', (t) => (t.transferIncluded ? 'Daxildir' : 'Daxil deyil')], ['Şirkət', (t) => t.company.name], ['Qiymət', (t) => `${money(t.price, t.currency)} başlayan`],
  ];
  return (
    <main className="shell page-content">
      <Crumb items={[['Müqayisə']]} />
      <div className="extra-heading"><h1>Turları müqayisə et</h1><p>Ən çox {MAX_COMPARE} tur seç və əsas xüsusiyyətləri müqayisə et.</p></div>
      <div className="result-search" style={{ maxWidth: 420, marginBottom: 14 }}><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Tur axtar" aria-label="Tur axtar" /></div>
      <div className="compare-pick">
        {shown.map((t) => (
          <button className={compare.has(t.slug) ? 'compare-choice chosen' : 'compare-choice'} aria-pressed={compare.has(t.slug)} key={t.id} onClick={() => compare.toggle(t.slug)} disabled={!compare.has(t.slug) && slugs.length >= MAX_COMPARE}>
            <span>{t.title}</span>{compare.has(t.slug) ? <Check size={17} /> : <Plus size={17} />}
          </button>
        ))}
      </div>
      {slugs.length < 2 ? <Empty image="empty-search" title="Müqayisə üçün tur seçin" copy="Yuxarıdakı siyahıdan iki və ya daha çox tur seçin." /> : detail.isError ? <ErrorBox message={errorMessage(detail.error)} onRetry={() => void detail.refetch()} /> : (
        <div className="compare-scroll" style={{ marginTop: 20 }}>
          <table className="compare-table">
            <thead><tr><th>Tur</th>{detail.data?.map((t) => <th key={t.id}><Link to={`/tours/${t.slug}`}>{t.title}</Link></th>)}</tr></thead>
            <tbody>{rows.map(([label, fn]) => <tr key={label}><th>{label}</th>{detail.data?.map((t) => <td key={t.id}>{fn(t)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
      {slugs.length > 0 && <div className="inline-actions"><button className="text-button" onClick={compare.clear}>Seçimi təmizlə</button></div>}
      <p className="help-line" style={{ marginTop: 14 }}><MapPin size={12} /> Tur səhifəsindən də "Müqayisə et" düyməsi ilə əlavə edə bilərsiniz.</p>
    </main>
  );
}
