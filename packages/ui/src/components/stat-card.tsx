import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../lib/cn';
import { Sparkline } from '../charts/trend';
import { useCountUp } from '../charts/hooks';
import { Skeleton } from './feedback';

const tints = {
  orange: { bg: 'bg-[#FFEDD5]', fg: 'text-[#C2410C]', line: '#F97316' },
  blue: { bg: 'bg-[#DBEAFE]', fg: 'text-[#1D4ED8]', line: '#2563EB' },
  teal: { bg: 'bg-[#CCFBF1]', fg: 'text-[#0F766E]', line: '#0D9488' },
  violet: { bg: 'bg-[#EDE9FE]', fg: 'text-[#6D28D9]', line: '#7C3AED' },
  pink: { bg: 'bg-[#FCE7F3]', fg: 'text-[#BE185D]', line: '#DB2777' },
} as const;
export type StatTone = keyof typeof tints;

/**
 * Headline number with an icon tile, a trend against the previous period and an optional sparkline.
 * Numbers count up on change (instant with reduced motion). Trend is coloured text with an arrow, never a pill.
 */
export function StatCard({ label, icon, tone = 'orange', value, format = (n) => String(n), delta, deltaGoodWhen = 'up', caption, spark, extra, loading, className }: {
  label: string; icon: ReactNode; tone?: StatTone; value: number | null; format?: (n: number) => string;
  delta?: number | null; deltaGoodWhen?: 'up' | 'down'; caption?: ReactNode; spark?: number[]; extra?: ReactNode; loading?: boolean; className?: string;
}) {
  const t = tints[tone];
  const shown = useCountUp(value ?? 0);
  const good = delta === null || delta === undefined || delta === 0 ? null : (delta > 0) === (deltaGoodWhen === 'up');
  return (
    <div className={cn('group flex h-full flex-col rounded-card border border-line bg-white p-5 transition-shadow duration-200 hover:shadow-md', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="type-label text-fg-2">{label}</p>
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-control [&>svg]:size-5', t.bg, t.fg)} aria-hidden="true">{icon}</span>
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-9 w-2/3" />
      ) : (
        <p className="num mt-2 text-[30px] font-bold leading-9 tracking-tight text-fg">{value === null ? '—' : format(shown)}</p>
      )}
      {extra}
      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs">
        {delta !== null && delta !== undefined && (
          <span className={cn('inline-flex items-center gap-0.5 font-semibold', good === null ? 'text-muted' : good ? 'text-success' : 'text-danger')}>
            {delta === 0 ? <Minus size={14} aria-hidden="true" /> : delta > 0 ? <ArrowUpRight size={14} aria-hidden="true" /> : <ArrowDownRight size={14} aria-hidden="true" />}
            {Math.abs(delta)}%
          </span>
        )}
        {caption && <span className="text-muted">{caption}</span>}
      </div>
      {spark && spark.length > 1 && <div className="-mx-1 mt-auto pt-2"><Sparkline data={spark} color={t.line} /></div>}
    </div>
  );
}
