import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '../lib/cn';
import { formatNumber } from '../lib/format';
import { IconButton } from './button';
import { useLink } from './provider';

export interface TabItem {
  value: string;
  label: string;
  count?: number;
  disabled?: boolean;
}

/** Plain text tabs with an active underline; never pills. Arrow keys move between tabs. */
export function Tabs({ items, value, onChange, label, className }: { items: TabItem[]; value: string; onChange: (value: string) => void; label?: string; className?: string }) {
  const list = useRef<HTMLDivElement>(null);
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
    const tabs = Array.from(list.current?.querySelectorAll<HTMLButtonElement>('[role=tab]:not(:disabled)') ?? []);
    const i = tabs.findIndex((t) => t === document.activeElement);
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    e.preventDefault();
    tabs[next]?.focus();
    tabs[next]?.click();
  };
  return (
    <div ref={list} role="tablist" aria-label={label} onKeyDown={onKey} className={cn('flex gap-6 overflow-x-auto border-b border-line [scrollbar-width:none]', className)}>
      {items.map((t) => {
        const active = t.value === value;
        return (
          <button
            key={t.value}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            disabled={t.disabled}
            onClick={() => onChange(t.value)}
            className={cn(
              '-mb-px inline-flex h-11 shrink-0 items-center gap-2 border-b-2 text-sm font-semibold whitespace-nowrap transition-colors disabled:opacity-50',
              active ? 'border-primary text-primary' : 'border-transparent text-fg-2 hover:text-fg',
            )}
          >
            {t.label}
            {t.count !== undefined && <span className={cn('num text-xs font-medium', active ? 'text-primary' : 'text-muted')}>{formatNumber(t.count)}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Rectangular segmented control (grid/list toggle, period switch). */
export function SegmentedControl<T extends string>({ options, value, onChange, label }: { options: { value: T; label?: string; icon?: ReactNode; ariaLabel?: string }[]; value: T; onChange: (value: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex overflow-hidden rounded-control border border-line-input bg-white">
      {options.map((o, i) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={o.ariaLabel ?? o.label}
            onClick={() => onChange(o.value)}
            className={cn('inline-flex h-10 min-w-10 items-center justify-center gap-2 px-3 text-sm font-semibold transition-colors max-md:h-11', i > 0 && 'border-l border-line-input', active ? 'bg-selected text-primary' : 'text-fg-2 hover:bg-page-alt')}
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export interface Crumb {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  const Link = useLink();
  return (
    <nav aria-label="Naviqasiya yolu" className={className}>
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-fg-2">
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} className="flex items-center gap-1.5">
              {c.to && !last ? (
                <Link to={c.to} className="rounded-item hover:text-fg hover:underline">
                  {c.label}
                </Link>
              ) : (
                <span aria-current={last ? 'page' : undefined} className={last ? 'font-medium text-fg' : undefined}>
                  {c.label}
                </span>
              )}
              {!last && <ChevronRight size={14} className="text-muted" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function pageWindow(page: number, total: number): (number | 'gap')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const out: (number | 'gap')[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(total - 1, page + 1);
  if (start > 2) out.push('gap');
  for (let p = start; p <= end; p++) out.push(p);
  if (end < total - 1) out.push('gap');
  out.push(total);
  return out;
}

/** Mirrors the API envelope: 1-based `page`, `size`, `totalElements`, `totalPages`. */
export function Pagination({ page, totalPages, total, size, onPageChange, className }: { page: number; totalPages: number; total: number; size: number; onPageChange: (page: number) => void; className?: string }) {
  if (total === 0) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(page * size, total);
  return (
    <nav aria-label="Səhifələmə" className={cn('flex flex-wrap items-center justify-between gap-3 py-3', className)}>
      <p className="type-p-body num text-fg-2">
        {formatNumber(from)}–{formatNumber(to)} / {formatNumber(total)}
      </p>
      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <IconButton label="İlk səhifə" variant="bordered" disabled={page <= 1} onClick={() => onPageChange(1)} className="max-md:hidden">
            <ChevronsLeft size={18} />
          </IconButton>
          <IconButton label="Əvvəlki səhifə" variant="bordered" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            <ChevronLeft size={18} />
          </IconButton>
          <div className="mx-1 flex items-center gap-1 max-md:hidden">
            {pageWindow(page, totalPages).map((p, i) =>
              p === 'gap' ? (
                <span key={`g${i}`} className="w-8 text-center text-muted" aria-hidden="true">
                  …
                </span>
              ) : (
                <button key={p} type="button" onClick={() => onPageChange(p)} aria-current={p === page ? 'page' : undefined} aria-label={`Səhifə ${p}`} className={cn('num size-10 rounded-control text-sm font-semibold', p === page ? 'bg-selected text-primary' : 'text-fg-2 hover:bg-page-alt')}>
                  {p}
                </button>
              ),
            )}
          </div>
          <span className="num mx-2 text-sm text-fg-2 md:hidden">
            {page} / {totalPages}
          </span>
          <IconButton label="Növbəti səhifə" variant="bordered" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
            <ChevronRight size={18} />
          </IconButton>
          <IconButton label="Son səhifə" variant="bordered" disabled={page >= totalPages} onClick={() => onPageChange(totalPages)} className="max-md:hidden">
            <ChevronsRight size={18} />
          </IconButton>
        </div>
      )}
    </nav>
  );
}
