import { LOGOUT_FAILED } from '@aztrip/api';
import { LogOut, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { fileUrl } from '../lib/api';

/** The account button of a signed-in visitor, an avatar so it never looks like the sign-in icon: opens a small panel with the profile and sign-out. */
export function UserMenu() {
  const { me, logout } = useAuth();
  const nav = useNavigate();
  const { pathname, search } = useLocation();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname, search]);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  if (!me) return null;
  const photo = fileUrl(me.user.avatarFileId);
  const initial = (me.user.fullName || me.user.email).trim().charAt(0).toLocaleUpperCase('az');

  async function leave() {
    setLeaving(true);
    setFailed(false);
    try {
      await logout();
      nav('/');
    } catch {
      setFailed(true);
      setLeaving(false);
    }
  }

  return (
    <div className="user-menu" ref={box}>
      <button ref={button} type="button" className="header-icon" aria-label="Hesab menyusu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {photo ? <img className="header-avatar" src={photo} alt="" /> : <span className="header-avatar" aria-hidden="true">{initial}</span>}
      </button>
      {open && (
        <div className="user-panel">
          <div className="user-panel-who">
            {me.user.fullName && <strong>{me.user.fullName}</strong>}
            <span>{me.user.email}</span>
          </div>
          <Link to="/account?view=profile" onClick={() => setOpen(false)}>
            <UserRound size={18} /> Profil
          </Link>
          <button type="button" disabled={leaving} onClick={leave}>
            <LogOut size={18} /> {leaving ? 'Çıxılır...' : 'Çıxış et'}
          </button>
          {failed && <p role="alert">{LOGOUT_FAILED}</p>}
        </div>
      )}
    </div>
  );
}
