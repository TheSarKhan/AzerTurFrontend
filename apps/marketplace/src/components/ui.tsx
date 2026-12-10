import { ChevronRight, Info, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { fileUrl } from '../lib/api';

export function Crumb({ items }: { items: [label: string, to?: string][] }) {
  return (
    <div className="crumb">
      <Link to="/">Ana səhifə</Link>
      {items.map(([label, to], i) => (
        <span key={label + i} className="crumb-part">
          <ChevronRight size={15} />
          {to ? <Link to={to}>{label}</Link> : label}
        </span>
      ))}
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="notice">
      <Info size={18} /> {children}
    </div>
  );
}

export function Empty({ image, title, copy, to, action }: { image: string; title: string; copy: string; to?: string; action?: string }) {
  return (
    <div className="results-empty">
      <img src={`/illustrations/${image}.webp`} alt="" />
      <h2>{title}</h2>
      <p>{copy}</p>
      {to && action && (
        <Link className="primary" to={to}>
          {action}
        </Link>
      )}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="results-empty">
      <img src="/illustrations/error-404.webp" alt="" />
      <h2>Məlumat yüklənmədi</h2>
      <p>{message}</p>
      {onRetry && (
        <button className="outline" onClick={onRetry}>
          Yenidən cəhd et
        </button>
      )}
    </div>
  );
}

export function Skeleton({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={`skeleton ${className}`} style={style} aria-hidden="true" />;
}

const ILLUSTRATION: Record<string, string> = { 'Daxili turlar': 'category-domestic', 'Xarici turlar': 'category-international' };
export const fallbackFor = (category?: string) => `/illustrations/${(category && ILLUSTRATION[category]) || 'category-custom-tour'}.webp`;

/** An uploaded photo; a tour without photos shows the artwork of its category instead of an empty box. */
export function Photo({ fileId, category, alt = '', className, eager }: { fileId?: string | null; category?: string; alt?: string; className?: string; eager?: boolean }) {
  const [broken, setBroken] = useState(false);
  const src = fileId && !broken ? fileUrl(fileId) : null;
  const [tall, setTall] = useState(false);
  return (
    <img className={className} src={src ?? fallbackFor(category)} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setBroken(true)}
      data-tall={tall || undefined} onLoad={(e) => setTall(Boolean(src) && e.currentTarget.naturalHeight > e.currentTarget.naturalWidth)} />
  );
}

export function Dialog({ open, onClose, title, children, actions }: { open: boolean; onClose: () => void; title: string; children: ReactNode; actions?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onCancel={onClose}>
      <div className="dialog-head">
        <h3>{title}</h3>
        <button className="icon-button" onClick={onClose} aria-label="Bağla">
          <X size={20} />
        </button>
      </div>
      <div className="dialog-body">{children}</div>
      {actions && <div className="dialog-actions">{actions}</div>}
    </dialog>
  );
}

/** Browser tab title per page. */
export function useTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} | AzTrip` : 'AzTrip';
  }, [title]);
}
