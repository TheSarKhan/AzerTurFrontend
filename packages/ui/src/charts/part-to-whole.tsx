import { useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { cn } from '../lib/cn';
import { categorical, orangeRamp } from './palette';
import { usePrefersReducedMotion } from './hooks';

export interface Slice {
  label: string;
  value: number;
  color?: string;
}

/**
 * Donut with a 2px surface gap between parts, the total in the centre and a legend that repeats every name, value and share,
 * so colour is never the only channel. Hovering a legend row or a part dims the rest.
 */
export function Donut({ slices, centerLabel, centerValue, formatValue = (n) => String(n), size = 200, label, className, stacked }: {
  stacked?: boolean; slices: Slice[]; centerLabel: string; centerValue?: string; formatValue?: (n: number) => string; size?: number; label: string; className?: string;
}) {
  const reduce = usePrefersReducedMotion();
  const [hover, setHover] = useState<number | null>(null);
  const parts = slices.filter((s) => s.value > 0).map((s, i) => ({ ...s, color: s.color ?? categorical[i % categorical.length]! }));
  const total = parts.reduce((a, b) => a + b.value, 0);
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);
  return (
    <figure className={cn('m-0 flex flex-col items-center gap-6', !stacked && 'sm:flex-row', className)}>
      <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${formatValue(p.value)}`).join(', ')}`}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip
              isAnimationActive={false}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as (Slice & { color: string }) | undefined;
                if (!active || !p) return null;
                return (
                  <div className="rounded-card border border-line bg-white px-3 py-2 shadow-overlay">
                    <p className="type-caption flex items-center gap-2 text-fg-2"><span className="h-0.5 w-3 rounded-full" style={{ background: p.color }} aria-hidden="true" />{p.label}</p>
                    <p className="num mt-0.5 text-base font-bold text-fg">{formatValue(p.value)} <span className="text-xs font-medium text-muted">{pct(p.value)}%</span></p>
                  </div>
                );
              }}
            />
            <Pie data={parts} dataKey="value" nameKey="label" innerRadius="66%" outerRadius="100%" paddingAngle={parts.length > 1 ? 2 : 0} cornerRadius={4} stroke="none" startAngle={90} endAngle={-270} isAnimationActive={!reduce} animationDuration={700} onMouseLeave={() => setHover(null)}>
              {parts.map((p, i) => (
                <Cell key={`${i}-${p.label}`} fill={p.color} fillOpacity={hover === null || hover === i ? 1 : 0.35} onMouseEnter={() => setHover(i)} style={{ transition: 'fill-opacity 150ms', outline: 'none' }} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="num text-[28px] font-bold leading-8 text-fg">{centerValue ?? formatValue(total)}</span>
          <span className="type-caption text-muted">{centerLabel}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 divide-y divide-line self-stretch">
        {parts.map((p, i) => (
          <li key={`${i}-${p.label}`} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className={cn('flex items-center gap-3 py-2 text-sm transition-opacity', hover !== null && hover !== i && 'opacity-50')}>
            <span className="size-3 shrink-0 rounded-[3px]" style={{ background: p.color }} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-fg-2">{p.label}</span>
            <span className="num font-semibold text-fg">{formatValue(p.value)}</span>
            <span className="num w-10 text-right text-muted">{pct(p.value)}%</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** Ordered stages (a sales funnel). One hue, light to dark, each bar sized against the largest stage. */
export function FunnelBars({ stages, formatValue = (n) => String(n), fill }: {
  fill?: boolean; stages: { label: string; value: number; detail?: string; color?: string }[]; formatValue?: (n: number) => string }) {
  const max = Math.max(1, ...stages.map((s) => s.value));
  return (
    <ol className={cn('flex flex-col gap-3', fill && 'flex-1 justify-between')}>
      {stages.map((s, i) => (
        <li key={`${i}-${s.label}`}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="text-fg-2">{s.label}</span>
            <span className="num font-semibold text-fg">{formatValue(s.value)}{s.detail && <span className="ml-2 font-normal text-muted">{s.detail}</span>}</span>
          </div>
          <div className="h-3 rounded-full bg-page-alt">
            <div className="h-3 rounded-full transition-[width] duration-700 ease-out" style={{ width: `${Math.max((s.value / max) * 100, s.value > 0 ? 3 : 0)}%`, background: s.color ?? orangeRamp[Math.min(i, orangeRamp.length - 1)] }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Circular fill for one ratio (seats taken of capacity). */
export function ProgressRing({ value, size = 48, label, color = '#F97316' }: { value: number; size?: number; label: string; color?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${Math.round(pct)}%`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F5F6F8" strokeWidth={6} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} style={{ transition: 'stroke-dashoffset 700ms ease-out' }} />
      </svg>
      <span className="num absolute inset-0 flex items-center justify-center text-[11px] font-bold text-fg" aria-hidden="true">{Math.round(pct)}%</span>
    </div>
  );
}
