import { useId } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { cn } from '../lib/cn';
import { chartInk, categorical } from './palette';
import { usePrefersReducedMotion } from './hooks';

export interface TrendPoint {
  label: string;
  value: number;
  /** Longer label for the tooltip, e.g. "12 dekabr 2026". */
  title?: string;
}

function TrendTooltip({ active, payload, formatValue, unit, color }: { active?: boolean; payload?: { payload: TrendPoint }[]; formatValue: (n: number) => string; unit?: string; color: string }) {
  if (!active || !payload?.length) return null;
  const p = payload[0]!.payload;
  return (
    <div className="rounded-card border border-line bg-white px-3 py-2 shadow-overlay">
      <p className="type-caption text-fg-2">{p.title ?? p.label}</p>
      <p className="mt-0.5 flex items-center gap-2 text-sm">
        <span className="h-0.5 w-3 rounded-full" style={{ background: color }} aria-hidden="true" />
        <span className="num text-base font-bold text-fg">{formatValue(p.value)}</span>
        {unit && <span className="text-xs text-muted">{unit}</span>}
      </p>
    </div>
  );
}

/**
 * Time series. `area` is a single series: 2px line over a 10% wash. `bar` is columns capped at 24px with a 4px rounded top.
 * One axis only. The crosshair snaps to the nearest day and the tooltip shows its value.
 */
export function TrendChart({ data, kind = 'area', color = categorical[0], height = 260, formatValue = (n) => String(n), unit, formatTick, className, label, fill }: {
  fill?: boolean; data: TrendPoint[]; kind?: 'area' | 'bar'; color?: string; height?: number; formatValue?: (n: number) => string; unit?: string; formatTick?: (n: number) => string; className?: string; label: string;
}) {
  const tick = formatTick ?? formatValue;
  const every = Math.max(0, Math.ceil(data.length / 7) - 1);
  const common = { data, margin: { top: 8, right: 8, left: 0, bottom: 0 } };
  const axes = (
    <>
      <CartesianGrid vertical={false} stroke={chartInk.grid} strokeWidth={1} />
      <XAxis dataKey="label" tickLine={false} axisLine={false} interval={every} tick={{ fill: chartInk.axis, fontSize: 12 }} tickMargin={10} />
      <YAxis tickLine={false} axisLine={false} width={44} tick={{ fill: chartInk.axis, fontSize: 12 }} tickFormatter={tick} allowDecimals={false} />
    </>
  );
  const tooltip = <Tooltip cursor={kind === 'area' ? { stroke: chartInk.axis, strokeWidth: 1 } : { fill: '#F5F6F8' }} content={<TrendTooltip formatValue={formatValue} unit={unit} color={color} />} isAnimationActive={false} />;
  return (
    <figure className={cn('m-0', fill && 'flex flex-1 flex-col', className)}>
      <div role="img" aria-label={label} style={fill ? { minHeight: height } : { height }} className={cn('animate-fade-in', fill && 'flex-1')}>
        <ResponsiveContainer width="100%" height="100%">
          {kind === 'area' ? (
            <AreaChart {...common}>
              {axes}
              {tooltip}
              <Area type="monotone" dataKey="value" stroke={color} strokeWidth={2} fill={color} fillOpacity={0.1} dot={false} activeDot={{ r: 5, fill: color, stroke: '#fff', strokeWidth: 2 }} isAnimationActive={false} />
            </AreaChart>
          ) : (
            <BarChart {...common}>
              {axes}
              {tooltip}
              <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {data.map((d, i) => (
            <tr key={i}>
              <th scope="row">{d.title ?? d.label}</th>
              <td>{formatValue(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Tiny trend line for stat tiles: no axes, current point marked. */
export function Sparkline({ data, color = categorical[0], height = 40 }: { data: number[]; color?: string; height?: number }) {
  const reduce = usePrefersReducedMotion();
  const id = useId();
  if (data.length < 2) return null;
  const points = data.map((v, i) => ({ i, v }));
  return (
    <div style={{ height }} aria-hidden="true" id={id}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points} margin={{ top: 6, right: 6, left: 6, bottom: 6 }}>
          <Line type="monotone" dataKey="v" stroke={color} strokeWidth={2} dot={(p: { cx?: number; cy?: number; index?: number }) => (p.index === points.length - 1 && p.cx !== undefined ? <circle key="end" cx={p.cx} cy={p.cy} r={4} fill={color} stroke="#fff" strokeWidth={2} /> : <g key={p.index} />)} isAnimationActive={!reduce} animationDuration={700} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
