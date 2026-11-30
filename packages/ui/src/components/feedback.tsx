import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle, X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { cn } from '../lib/cn';

export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const toneText: Record<Tone, string> = {
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
  info: 'text-info',
  neutral: 'text-fg-2',
};
const toneIcon = { success: CheckCircle2, warning: AlertTriangle, danger: XCircle, info: Info, neutral: Info } as const;

export function Spinner({ size = 20, className, label }: { size?: number; className?: string; label?: string }) {
  return (
    <span role={label ? 'status' : undefined} aria-label={label} className="inline-flex">
      <Loader2 size={size} className={cn('animate-spin-slow', className)} aria-hidden="true" />
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-item bg-line', className)} />;
}

/** Functional status: coloured text with an optional static icon. Never colour alone, the status name is always written. */
export function StatusText({ tone = 'neutral', children, icon = true, className }: { tone?: Tone; children: ReactNode; icon?: boolean; className?: string }) {
  const Icon = toneIcon[tone];
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-sm font-medium', toneText[tone], className)}>
      {icon && tone !== 'neutral' && <Icon size={16} aria-hidden="true" />}
      {children}
    </span>
  );
}

/** Inline message with a status icon; sits in the page flow (form errors, notices). */
export function Alert({ tone = 'info', title, children, action, className }: { tone?: Exclude<Tone, 'neutral'>; title?: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  const Icon = toneIcon[tone];
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-card border border-line bg-white p-4', className)}>
      <Icon size={20} className={cn('mt-0.5 shrink-0', toneText[tone])} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="type-p-card text-fg">{title}</p>}
        {children && <div className={cn('type-p-body text-fg-2', title && 'mt-1')}>{children}</div>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}

// ---------------- toasts ----------------
interface ToastInput {
  title: string;
  description?: string;
  tone?: Exclude<Tone, 'neutral'>;
  duration?: number;
}
interface ToastItem extends ToastInput {
  id: number;
}
const ToastContext = createContext<{ show: (t: ToastInput) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const dismiss = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const show = useCallback((t: ToastInput) => {
    const id = ++seq.current;
    setItems((l) => [...l.slice(-3), { ...t, id }]);
  }, []);
  const value = useMemo(() => ({ show }), [show]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex flex-col items-stretch gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:w-96" aria-live="polite">
        {items.map((t) => (
          <ToastCard key={t.id} item={t} onDismiss={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastCard({ item, onDismiss }: { item: ToastItem; onDismiss: () => void }) {
  const tone = item.tone ?? 'info';
  const Icon = toneIcon[tone];
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, item.duration ?? (tone === 'danger' ? 8000 : 5000));
    return () => window.clearTimeout(timer);
  }, [item.duration, onDismiss, tone]);
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className="pointer-events-auto flex animate-slide-up gap-3 rounded-card border border-line bg-white p-4 shadow-overlay">
      <Icon size={20} className={cn('mt-0.5 shrink-0', toneText[tone])} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="type-p-card text-fg">{item.title}</p>
        {item.description && <p className="type-p-body mt-0.5 text-fg-2">{item.description}</p>}
      </div>
      <button type="button" onClick={onDismiss} aria-label="Bağla" className="-m-1 size-8 shrink-0 rounded-item text-muted hover:bg-page-alt hover:text-fg">
        <X size={16} className="mx-auto" />
      </button>
    </div>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
