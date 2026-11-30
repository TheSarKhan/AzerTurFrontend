import { Check, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { useIsMobile, useLockScroll, useOnClickOutside } from '../lib/hooks';
import { Button, IconButton } from './button';

// ---------------- modal base on the native <dialog> (focus trap, ESC and inert background for free) ----------------
function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  useLockScroll(open);
  return {
    ref,
    onCancel: (e: React.SyntheticEvent) => {
      e.preventDefault();
      onClose();
    },
    onClick: (e: React.MouseEvent<HTMLDialogElement>) => {
      if (e.target === e.currentTarget) onClose();
    },
  };
}

const dialogWidth = { sm: 'max-w-[400px]', md: 'max-w-[560px]', lg: 'max-w-[760px]' } as const;

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: keyof typeof dialogWidth;
  children?: ReactNode;
  footer?: ReactNode;
}

/** 400px for confirmations, 560px standard. Clear title, close button, ESC and backdrop click close it. */
export function Dialog({ open, onClose, title, description, size = 'md', children, footer }: DialogProps) {
  const id = useId();
  const d = useDialog(open, onClose);
  return (
    <dialog
      ref={d.ref}
      onCancel={d.onCancel}
      onClick={d.onClick}
      aria-labelledby={`${id}-t`}
      aria-describedby={description ? `${id}-d` : undefined}
      className={cn('m-auto w-[calc(100%-32px)] rounded-card bg-white shadow-overlay open:animate-slide-up', dialogWidth[size])}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-64px)] flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
            <div className="min-w-0">
              <h2 id={`${id}-t`} className="type-p-section text-fg">
                {title}
              </h2>
              {description && (
                <p id={`${id}-d`} className="type-p-body mt-1 text-fg-2">
                  {description}
                </p>
              )}
            </div>
            <IconButton label="Bağla" onClick={onClose} className="-mr-2 -mt-1">
              <X size={20} />
            </IconButton>
          </div>
          {children && <div className="overflow-y-auto px-6 py-5">{children}</div>}
          {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-line px-6 py-4">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, description, confirmLabel = 'Təsdiq et', cancelLabel = 'Ləğv et', destructive, loading, children }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; description?: string; confirmLabel?: string; cancelLabel?: string; destructive?: boolean; loading?: boolean; children?: ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={destructive ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  );
}

// ---------------- drawer ----------------
export function Drawer({ open, onClose, title, side = 'right', children, footer, width = 440 }: { open: boolean; onClose: () => void; title: string; side?: 'right' | 'left' | 'bottom'; children?: ReactNode; footer?: ReactNode; width?: number }) {
  const id = useId();
  const d = useDialog(open, onClose);
  const pos = side === 'bottom' ? 'mb-0 mt-auto w-full max-w-none rounded-t-card' : side === 'left' ? 'ml-0 mr-auto h-dvh max-h-none rounded-none' : 'ml-auto mr-0 h-dvh max-h-none rounded-none';
  return (
    <dialog
      ref={d.ref}
      onCancel={d.onCancel}
      onClick={d.onClick}
      aria-labelledby={`${id}-t`}
      style={side === 'bottom' ? undefined : { width: `min(${width}px, 100vw)` }}
      className={cn('m-0 bg-white shadow-overlay max-w-none', pos, open && (side === 'bottom' ? 'animate-slide-up' : 'animate-slide-left'))}
    >
      {open && (
        <div className={cn('flex flex-col', side === 'bottom' ? 'max-h-[85dvh]' : 'h-dvh')}>
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-3">
            <h2 id={`${id}-t`} className="type-p-section text-fg">
              {title}
            </h2>
            <IconButton label="Bağla" onClick={onClose} className="-mr-2">
              <X size={20} />
            </IconButton>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-3 border-t border-line px-5 py-4">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

// ---------------- popover: anchored panel on desktop, bottom sheet on phones ----------------
export function Popover({ trigger, children, align = 'start', title, panelClassName }: {
  trigger: (props: { open: boolean; toggle: () => void; ref: React.RefObject<HTMLButtonElement | null>; 'aria-haspopup': 'dialog'; 'aria-expanded': boolean }) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'start' | 'end';
  title: string;
  panelClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const mobile = useIsMobile();
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  useOnClickOutside(wrap, () => setOpen(false), open && !mobile);
  const close = () => {
    setOpen(false);
    btn.current?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  };
  return (
    <div ref={wrap} className="relative" onKeyDown={onKey}>
      {trigger({ open, toggle: () => setOpen((o) => !o), ref: btn, 'aria-haspopup': 'dialog', 'aria-expanded': open })}
      {open && !mobile && (
        <div role="dialog" aria-label={title} className={cn('absolute z-40 mt-2 animate-fade-in rounded-card border border-line bg-white p-4 shadow-overlay', align === 'end' ? 'right-0' : 'left-0', panelClassName)}>
          {children(close)}
        </div>
      )}
      {mobile && (
        <Drawer open={open} onClose={close} title={title} side="bottom">
          {children(close)}
        </Drawer>
      )}
    </div>
  );
}

// ---------------- dropdown menu (row actions, user menu) ----------------
export interface MenuItem {
  label: string;
  icon?: ReactNode;
  onSelect?: () => void;
  href?: string;
  destructive?: boolean;
  disabled?: boolean;
  /** Why the action is unavailable; shown as the tooltip text so permission gaps are explained. */
  reason?: string;
  separatorBefore?: boolean;
}

export function Menu({ trigger, items, align = 'end', label }: { trigger: ReactNode; items: MenuItem[]; align?: 'start' | 'end'; label: string }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useOnClickOutside(wrap, () => setOpen(false), open);
  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>('[role=menuitem]:not([aria-disabled=true])')?.focus();
  }, [open]);
  const move = (dir: 1 | -1) => {
    const nodes = Array.from(list.current?.querySelectorAll<HTMLElement>('[role=menuitem]:not([aria-disabled=true])') ?? []);
    const i = nodes.indexOf(document.activeElement as HTMLElement);
    nodes[(i + dir + nodes.length) % nodes.length]?.focus();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') (e.preventDefault(), move(1));
    else if (e.key === 'ArrowUp') (e.preventDefault(), move(-1));
    else if (e.key === 'Escape') {
      setOpen(false);
      wrap.current?.querySelector<HTMLElement>('button')?.focus();
    } else if (e.key === 'Tab') setOpen(false);
  };
  return (
    <div ref={wrap} className="relative inline-block" onKeyDown={onKey}>
      <span onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} className="contents">
        {trigger}
      </span>
      {open && (
        <div ref={list} role="menu" aria-label={label} className={cn('absolute z-40 mt-1 min-w-52 animate-fade-in rounded-card border border-line bg-white p-1.5 shadow-overlay', align === 'end' ? 'right-0' : 'left-0')}>
          {items.map((it, i) => {
            const cls = cn('flex min-h-10 w-full items-center gap-2.5 rounded-item px-3 text-left text-sm font-medium', it.destructive ? 'text-danger hover:bg-page-alt' : 'text-fg hover:bg-page-alt', it.disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent');
            const common = {
              role: 'menuitem' as const,
              'aria-disabled': it.disabled || undefined,
              tabIndex: -1,
              title: it.disabled ? it.reason : undefined,
              className: cls,
            };
            const click = () => {
              if (it.disabled) return;
              setOpen(false);
              it.onSelect?.();
            };
            return (
              <div key={i}>
                {it.separatorBefore && <div className="my-1.5 h-px bg-line" role="separator" />}
                {it.href && !it.disabled ? (
                  <a {...common} href={it.href} onClick={click}>
                    {it.icon}
                    {it.label}
                  </a>
                ) : (
                  <button {...common} type="button" onClick={click}>
                    {it.icon}
                    {it.label}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------- tooltip ----------------
export function Tooltip({ label, children, side = 'top' }: { label: string; children: ReactNode; side?: 'top' | 'right' | 'bottom' }) {
  const id = useId();
  const pos = side === 'top' ? 'bottom-full left-1/2 mb-1.5 -translate-x-1/2' : side === 'bottom' ? 'top-full left-1/2 mt-1.5 -translate-x-1/2' : 'left-full top-1/2 ml-2 -translate-y-1/2';
  return (
    <span className="group/tip relative inline-flex" aria-describedby={id}>
      {children}
      <span role="tooltip" id={id} className={cn('pointer-events-none absolute z-50 hidden whitespace-nowrap rounded-item bg-fg px-2.5 py-1.5 text-xs font-medium text-white group-hover/tip:block group-focus-within/tip:block', pos)}>
        {label}
      </span>
    </span>
  );
}

export function SelectedMark() {
  return <Check size={16} className="text-primary" aria-hidden="true" />;
}
