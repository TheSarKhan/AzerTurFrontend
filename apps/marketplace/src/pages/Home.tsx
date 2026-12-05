import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BedDouble, CalendarDays, ChevronDown, ChevronRight, Compass, LayoutGrid, MapPin, Plane, Search, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Empty, Photo } from '../components/ui';
import { TourGrid, TourGridSkeleton } from '../components/TourCard';
import { ErrorBox, useTitle } from '../components/ui';
import { api, P } from '../lib/api';
import { HOME_CATEGORIES, useCityCovers } from '../lib/queries';
import type { HomeData } from '../lib/types';

const TABS = [
  { label: 'Turlar', Icon: Compass },
  { label: 'Otellər', Icon: BedDouble },
  { label: 'Aviabiletlər', Icon: Plane },
  { label: 'Digər xidmətlər', Icon: LayoutGrid },
] as const;
const TAB_LINK: Record<string, string> = { Otellər: '/services/hotel', Aviabiletlər: '/services/flight', 'Digər xidmətlər': '/travel-request' };

const FAQ = [
  ['Rezervasiya necə işləyir?', 'Hesabınıza daxil olub sorğu göndərdikdən sonra şirkət məlumatları yoxlayır və təsdiq üçün sizinlə əlaqə saxlayır.'],
  ['Onlayn ödəniş mümkündür?', 'İlkin mərhələdə ödəniş birbaşa səyahət şirkətinə edilir.'],
  ['Fərdi səyahət üçün təklif ala bilərəm?', 'Bəli, səyahət sorğusu yaradaraq seçimlərinizi paylaşa bilərsiniz.'],
];

export function HomePage() {
  useTitle();
  const nav = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]['label']>('Turlar');
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('');
  const [travelers, setTravelers] = useState('2');
  const home = useQuery({ queryKey: ['home'], queryFn: () => api.get<HomeData>(`${P}/home`) });
  const covers = useCityCovers().data;
  const faqRemote = useQuery({ queryKey: ['faq'], queryFn: () => api.get<{ question: string; answer: string }[]>(`${P}/content/faq`, { audience: 'CUSTOMER' }) });
  const faq: string[][] = faqRemote.data && faqRemote.data.length > 0 ? faqRemote.data.slice(0, 3).map((x) => [x.question, x.answer]) : FAQ;

  function search(e: FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (query.trim()) p.set('q', query.trim());
    if (date) p.set('date', date);
    p.set('travelers', travelers);
    nav(`/tours?${p.toString()}`);
  }

  const d = home.data;
  return (
    <div className="home-layout">
      <div className="home-main">
        <section className="hero">
          <div className="shell hero-inner">
            <div className="hero-copy">
              <h1>Növbəti səyahətini burada tap</h1>
              <p>İstiqamətləri kəşf et, təklifləri müqayisə et və sənə uyğun səyahəti seç.</p>
            </div>
          </div>
        </section>
        <div className="shell search-wrap">
          <div className="search-box">
            <div className="search-tabs">
              {TABS.map(({ label, Icon }) => (
                <button key={label} className={tab === label ? 'active' : ''} onClick={() => setTab(label)}>
                  <Icon size={22} />
                  {label}
                </button>
              ))}
            </div>
            {tab === 'Turlar' ? (
              <form className="search-form" onSubmit={search}>
                <label className="search-field">
                  <MapPin size={21} />
                  <span>
                    <strong>Hara getmək istəyirsən?</strong>
                    <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ölkə, şəhər və ya tur" />
                  </span>
                </label>
                <label className="search-field">
                  <CalendarDays size={21} />
                  <span>
                    <strong>Tarix</strong>
                    <input type="date" aria-label="Səyahət tarixi" min={new Date().toISOString().slice(0, 10)} value={date} onChange={(e) => setDate(e.target.value)} />
                  </span>
                </label>
                <label className="search-field">
                  <Users size={21} />
                  <span>
                    <strong>Səyahətçilər</strong>
                    <select aria-label="Səyahətçi sayı" value={travelers} onChange={(e) => setTravelers(e.target.value)}>
                      {[2, 1, 3, 4, 5, 6].map((n) => (
                        <option key={n} value={n}>
                          {n} nəfər
                        </option>
                      ))}
                    </select>
                  </span>
                </label>
                <button className="primary search-submit">
                  <Search size={19} /> Axtar
                </button>
              </form>
            ) : (
              <div className="request-inline">
                <span>{tab} üçün sənə uyğun təkliflər al.</span>
                <Link to={TAB_LINK[tab] ?? '/travel-request'} className="primary">
                  Sorğu yarat
                </Link>
              </div>
            )}
          </div>
        </div>

        <section className="section shell categories">
          <div className="section-heading">
            <div>
              <h2>Səyahət üçün bütün xidmətlər</h2>
              <p>Sənə uyğun xidməti seç və təklifləri kəşf et.</p>
            </div>
          </div>
          <div className="category-grid">
            {HOME_CATEGORIES.map((c) => (
              <Link to={c.to} className="category" key={c.name}>
                <img src={`/illustrations/category-${c.image}.webp`} alt="" loading="lazy" />
                <span>{c.name}</span>
                <ChevronRight size={16} />
              </Link>
            ))}
          </div>
        </section>

        {home.isError ? (
          <section className="section shell">
            <ErrorBox message="Turlar hazırda yüklənə bilmədi." onRetry={() => void home.refetch()} />
          </section>
        ) : d && d.featured.length === 0 ? (
          <section className="section shell">
            <Empty image="empty-search" title="Turlar tezliklə burada olacaq" copy="Şirkətlər təkliflərini əlavə etdikcə burada görünəcək. İndidən səyahət sorğusu göndərə bilərsiniz." to="/travel-request" action="Səyahət sorğusu yarat" />
          </section>
        ) : (
          <>
            <section className="section shell">
              <div className="section-heading">
                <div>
                  <h2>Seçilmiş səyahətlər</h2>
                  <p>İlham almaq üçün sənin üçün seçdiyimiz turlar.</p>
                </div>
                <Link className="section-link" to="/tours">
                  Bütün turlara bax <ArrowRight size={16} />
                </Link>
              </div>
              {d ? <TourGrid items={d.featured.slice(0, 7)} oneRow /> : <TourGridSkeleton />}
            </section>

            {d && d.destinations.length > 0 && (
              <section className="section shell">
                <div className="section-heading">
                  <div>
                    <h2>Populyar istiqamətlər</h2>
                    <p>Yaxından tanımaq istədiyin yerləri seç.</p>
                  </div>
                  <Link className="section-link" to="/destinations">
                    İstiqamətləri kəşf et <ArrowRight size={16} />
                  </Link>
                </div>
                <div className="destination-grid">
                  {d.destinations.slice(0, 4).map((x) => (
                    <Link to={`/destinations/${x.slug}`} className="destination" key={x.id}>
                      <Photo fileId={covers?.[x.name]} category={x.country === 'Azərbaycan' ? 'Daxili turlar' : 'Xarici turlar'} />
                      <div>
                        <span>İstiqaməti kəşf et</span>
                        <strong>{x.name}</strong>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            <section className="section shell">
              <div className="request-banner">
                <div>
                  <h2>Planın var, amma uyğun tur tapa bilmirsən?</h2>
                  <p>İstəklərini bizimlə paylaş, sənə uyğun səyahət təklifləri al.</p>
                  <Link to="/travel-request" className="primary">
                    Səyahət sorğusu yarat <ArrowRight size={18} />
                  </Link>
                </div>
                <img src="/illustrations/travel-request.webp" alt="" />
              </div>
            </section>

            {d && d.domestic.length > 0 && (
              <section className="section shell">
                <div className="section-heading">
                  <div>
                    <h2>Azərbaycanda kəşf ediləcək yerlər</h2>
                    <p>Yaxın istiqamətlərə yeni gözlə bax.</p>
                  </div>
                  <Link className="section-link" to="/tours?category=DOMESTIC_TOUR">
                    Daxili turlara bax <ArrowRight size={16} />
                  </Link>
                </div>
                <TourGrid items={d.domestic.slice(0, 7)} oneRow />
              </section>
            )}

            {d && d.international.length > 0 && (
              <section className="section shell">
                <div className="section-heading">
                  <div>
                    <h2>Xaricdə səyahət</h2>
                    <p>Yeni ölkələr kəşf et.</p>
                  </div>
                  <Link className="section-link" to="/tours?category=INTERNATIONAL_TOUR">
                    Xarici turlara bax <ArrowRight size={16} />
                  </Link>
                </div>
                <TourGrid items={d.international.slice(0, 7)} oneRow />
              </section>
            )}
          </>
        )}

        <section className="section shell faq">
          <div>
            <h2>Sualların var?</h2>
            <p>Səyahətini planlaşdırmağa kömək edək.</p>
          </div>
          <div>
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <ChevronDown size={18} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
