import { useQuery } from '@tanstack/react-query';
import { errorMessage, isApiError } from '@aztrip/api';
import { ArrowRight, Building2, ShieldCheck } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { TourGrid, TourGridSkeleton } from '../components/TourCard';
import { Crumb, Empty, ErrorBox, Photo, Skeleton, useTitle } from '../components/ui';
import { api, fileUrl, P } from '../lib/api';
import { Flag } from '../components/Flag';
import { money } from '../lib/format';
import { SERVICES, useCityCovers } from '../lib/queries';
import type { CompanyCard, CompanyProfile, Destination, Page, TourCardData } from '../lib/types';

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
                <h2>{d.name}</h2>
                <span className="place-line"><Flag country={d.country} />{d.country}</span>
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
              <h1>{d.name} səyahətləri</h1>
              <span className="place-line"><Flag country={d.country} />{d.country}</span>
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
