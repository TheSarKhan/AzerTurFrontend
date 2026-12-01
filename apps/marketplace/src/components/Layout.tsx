import { ChevronDown, Heart, Menu, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { useFavorites } from '../lib/favorites';

function Header() {
  const [menu, setMenu] = useState(false);
  const { ids } = useFavorites();
  const { me } = useAuth();
  const { pathname } = useLocation();
  useEffect(() => {
    setMenu(false);
  }, [pathname]);
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link className="wordmark" to="/" aria-label="AzTrip ana səhifə">
          <span className="wordmark-symbol">A</span>
          <span>AzTrip</span>
        </Link>
        <nav className="main-nav">
          <Link to="/tours">Turlar</Link>
          <Link to="/destinations">İstiqamətlər</Link>
          <Link to="/companies">Şirkətlər</Link>
          <Link to="/travel-request">Səyahət sorğusu</Link>
        </nav>
        <div className="header-actions">
          <span className="language">
            AZ <ChevronDown size={14} />
          </span>
          <Link className="header-icon" to="/favorites" aria-label="Seçilmişlər">
            <Heart size={21} />
            {ids.length > 0 && <span>{ids.length}</span>}
          </Link>
          <Link className="header-icon" to="/account" aria-label={me ? 'Hesabım' : 'Giriş'} title={me ? me.user.fullName : 'Giriş'}>
            <User size={21} />
          </Link>
          <Link className="partner-link" to="/partners">
            Biznes üçün
          </Link>
          <button className="menu-button" onClick={() => setMenu(!menu)} aria-label={menu ? 'Menyunu bağla' : 'Menyunu aç'}>
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {menu && (
        <nav className="mobile-nav">
          <Link to="/tours">Bütün turlar</Link>
          <Link to="/tours?category=DOMESTIC_TOUR">Daxili turlar</Link>
          <Link to="/tours?category=INTERNATIONAL_TOUR">Xarici turlar</Link>
          <Link to="/destinations">İstiqamətlər</Link>
          <Link to="/companies">Şirkətlər</Link>
          <Link to="/travel-request">Səyahət sorğusu</Link>
          <Link to="/compare">Müqayisə</Link>
          <Link to="/account">{me ? 'Hesabım' : 'Giriş və qeydiyyat'}</Link>
          <Link to="/favorites">Seçilmişlər</Link>
          <Link to="/partners">Biznes üçün</Link>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="shell footer-grid">
        <div>
          <Link className="wordmark" to="/">
            <span className="wordmark-symbol">A</span>
            <span>AzTrip</span>
          </Link>
          <p>Yeni yerlər, yeni hekayələr. Səyahətini özünə uyğun planlaşdır.</p>
        </div>
        <div>
          <strong>Kəşf et</strong>
          <Link to="/tours">Bütün turlar</Link>
          <Link to="/tours?category=DOMESTIC_TOUR">Daxili turlar</Link>
          <Link to="/tours?category=INTERNATIONAL_TOUR">Xarici turlar</Link>
        </div>
        <div>
          <strong>AzTrip</strong>
          <Link to="/destinations">İstiqamətlər</Link>
          <Link to="/companies">Şirkətlər</Link>
          <Link to="/compare">Müqayisə</Link>
          <Link to="/travel-request">Səyahət sorğusu</Link>
          <Link to="/favorites">Seçilmişlər</Link>
          <Link to="/track-booking">Rezervasiyanı izlə</Link>
          <Link to="/account">Hesabım</Link>
          <Link to="/partners">Biznes üçün</Link>
        </div>
        <div>
          <strong>Kömək</strong>
          <Link to="/about">Haqqımızda</Link>
          <Link to="/contact">Əlaqə</Link>
          <Link to="/faq">Suallar</Link>
          <Link to="/legal/privacy">Məxfilik</Link>
          <Link to="/legal/terms">İstifadə şərtləri</Link>
          <Link to="/legal/cancellation">Ləğv şərtləri</Link>
        </div>
      </div>
      <div className="shell footer-bottom">
        <span>© {new Date().getFullYear()} AzTrip</span>
        <Link to="/photo-credits">Foto mənbələri</Link>
      </div>
    </footer>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <div className="market">
      <Header />
      <Outlet />
      <Footer />
    </div>
  );
}
