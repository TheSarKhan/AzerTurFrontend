import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Skeleton } from './feedback';

export function Card({ children, className, padded = true, as: Tag = 'section' }: { children: ReactNode; className?: string; padded?: boolean; as?: 'section' | 'div' | 'article' }) {
  return <Tag className={cn('min-w-0 rounded-card border border-line bg-white', padded && 'p-6', className)}>{children}</Tag>;
}

export function CardHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 className="type-p-card text-fg">{title}</h2>
        {description && <p className="type-p-body mt-0.5 text-fg-2">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/** Number plus caption. Trend is plain coloured text with an arrow, never a pill. */
export function KpiCard({ label, value, caption, trend, loading }: { label: string; value: ReactNode; caption?: string; trend?: { value: string; direction: 'up' | 'down'; good?: boolean }; loading?: boolean }) {
  return (
    <div className="rounded-card border border-line bg-white p-5">
      <p className="type-label text-fg-2">{label}</p>
      {loading ? <Skeleton className="mt-2 h-10 w-2/3" /> : <p className="type-kpi mt-1 text-fg">{value}</p>}
      {(caption || trend) && (
        <p className="type-caption mt-1 flex flex-wrap items-center gap-x-2 text-muted">
          {trend && (
            <span className={cn('inline-flex items-center gap-0.5 font-semibold', trend.good === false ? 'text-danger' : 'text-success')}>
              {trend.direction === 'up' ? <ArrowUpRight size={14} aria-hidden="true" /> : <ArrowDownRight size={14} aria-hidden="true" />}
              {trend.value}
            </span>
          )}
          {caption}
        </p>
      )}
    </div>
  );
}

/** Label/value pairs on separate lines, divided by hairlines. */
export function DescriptionList({ items, className }: { items: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={cn('divide-y divide-line', className)}>
      {items.map((it) => (
        <div key={it.label} className="grid grid-cols-[minmax(0,140px)_1fr] gap-4 py-3 max-sm:grid-cols-1 max-sm:gap-1">
          <dt className="type-p-body text-fg-2">{it.label}</dt>
          <dd className="type-p-body min-w-0 break-words text-fg">{it.value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
