import { Logo } from '@aztrip/brand';
import { ChevronDown, Heart, Menu, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useSearchParams } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { openAuth } from '../lib/authDialog';
import { useFavorites } from '../lib/favorites';
import { NotificationBell } from './AccountNotifications';
import { AuthDialog, AuthLink } from './AuthDialog';
import { UserMenu } from './UserMenu';

function Header() {
  const [menu, setMenu] = useState(false);
  const { ids } = useFavorites();
  const { me } = useAuth();
  const { pathname, search } = useLocation();
  useEffect(() => {
    setMenu(false);
  }, [pathname, search]);
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link className="brand-link" to="/" aria-label="AzTrip ana səhifə">
          <Logo height={38} />
        </Link>
        <nav className="main-nav">
          <Link to="/tours">Turlar</Link>
          <Link to="/destinations">İstiqamətlər</Link>
          <Link to="/companies">Şirkətlər</Link>
          <Link to="/partners">Şirkət qeydiyyatı</Link>
        </nav>
        <div className="header-actions">
          <span className="language">
            AZ <ChevronDown size={14} />
          </span>
          <Link className="header-icon" to="/favorites" aria-label="Seçilmişlər">
            <Heart size={21} />
            {ids.length > 0 && <span>{ids.length}</span>}
          </Link>
          {me && <NotificationBell />}
          {me ? (
            <UserMenu />
          ) : (
            <AuthLink className="header-icon header-account-small" aria-label="Daxil ol" title="Daxil ol">
              <User size={21} />
            </AuthLink>
          )}
          {!me && <AuthLink className="header-signup">Giriş et / Qeydiyyatdan keç</AuthLink>}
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
          {me ? (
            <Link to="/account">Hesabım</Link>
          ) : (
            <AuthLink onClick={() => setMenu(false)}>Giriş et / Qeydiyyatdan keç</AuthLink>
          )}
          <Link to="/favorites">Seçilmişlər</Link>
          <Link to="/partners">Şirkət qeydiyyatı</Link>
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
          <Link className="brand-link" to="/" aria-label="AzTrip ana səhifə">
            <Logo height={38} />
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
          <Link to="/favorites">Seçilmişlər</Link>
          <AuthLink>Hesabım</AuthLink>
          <Link to="/partners">Şirkət qeydiyyatı</Link>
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
  const fullScreen = pathname === '/partners';
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  // the business panel has no sign-in page of its own, it sends people here
  const [params, setParams] = useSearchParams();
  const signin = params.has('signin');
  useEffect(() => {
    if (!signin) return;
    openAuth({ switching: true });
    setParams(
      (p) => {
        p.delete('signin');
        return p;
      },
      { replace: true },
    );
  }, [signin, setParams]);
  return (
    <div className="market">
      {!fullScreen && <Header />}
      <AuthDialog />
      <Outlet />
      {!fullScreen && <Footer />}
    </div>
  );
}
