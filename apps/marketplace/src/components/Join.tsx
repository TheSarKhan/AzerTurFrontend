import { Logo } from '@aztrip/brand';
import type { LucideIcon } from 'lucide-react';
import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Link } from 'react-router';
import '../styles/join.css';

export function JoinShell({ title, text, points, numbered, children }: {
  tone: 'orange' | 'navy'; image: string; title: string; text: string;
  points: [LucideIcon, string][]; numbered?: boolean; children: ReactNode;
}) {
  return <main className={'join-page'+(numbered?' join-page-company':'')}>
    <div className="join-brand"><Link to="/" aria-label="AzTrip ana səhifə"><Logo height={38}/></Link><Link to="/" className="join-home">Ana səhifəyə qayıt</Link></div>
    <div className="join-layout">
      <aside className="join-visual">
        <div className="join-visual-copy"><h2>{title}</h2><p>{text}</p></div>
        <picture className="join-picture"><source media="(max-width: 767px)" srcSet="/illustrations/auth-popup-wide.webp"/><img className="join-art" src="/illustrations/auth-popup.webp" alt="" /></picture>
        {numbered && <ol className="join-steps">{points.map(([,label])=><li key={label}>{label}</li>)}</ol>}
      </aside>
      <section className="join-form">{children}</section>
    </div>
  </main>;
}

export function JoinField({ label, icon: _icon, error, type = 'text', wide, ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string; icon: LucideIcon; error?: string; wide?: boolean }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const password = type === 'password';
  return <div className={wide ? 'join-field wide' : 'join-field'}>
    <label htmlFor={id}>{label}</label>
    <div className={error ? 'join-input invalid' : 'join-input'}>
      <input id={id} type={password && shown ? 'text' : type} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} {...input}/>
      {password && <button type="button" onClick={()=>setShown(!shown)} aria-label={shown?'Parolu gizlət':'Parolu göstər'}>{shown?'Gizlət':'Göstər'}</button>}
    </div>
    {error && <span className="form-error" id={`${id}-error`}>{error}</span>}
  </div>;
}
