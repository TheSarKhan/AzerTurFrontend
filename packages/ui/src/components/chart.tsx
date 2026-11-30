import { cn } from '../lib/cn';

export interface BarDatum {
  label: string;
  value: number;
  /** Text for the tooltip and the screen-reader table. */
  detail?: string;
}

/**
 * Solid single-colour columns. The data is repeated in a visually hidden table, so the chart is never the only way to read it.
 * Labels on the axis are thinned out automatically when there are many bars.
 */
export function BarChart({ data, caption, height = 200, formatValue = (n) => String(n), className }: { data: BarDatum[]; caption: string; height?: number; formatValue?: (n: number) => string; className?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const top = niceMax(max);
  const every = Math.max(1, Math.ceil(data.length / 8));
  return (
    <figure className={cn('m-0', className)}>
      <div className="flex gap-3" role="img" aria-label={caption}>
        <div className="flex flex-col justify-between pb-6 text-right text-xs text-muted num" style={{ height }} aria-hidden="true">
          <span>{formatValue(top)}</span>
          <span>{formatValue(Math.round(top / 2))}</span>
          <span>0</span>
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col justify-between" style={{ height: height - 24 }} aria-hidden="true">
            <span className="border-t border-line" />
            <span className="border-t border-line" />
            <span className="border-t border-line" />
          </div>
          <div className="relative flex items-end gap-[3px]" style={{ height }}>
            {data.map((d, i) => (
              <div key={`${d.label}-${i}`} className="group/bar flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={`${d.label}: ${d.detail ?? formatValue(d.value)}`}>
                <div className="w-full max-w-8 rounded-t-[3px] bg-brand transition-opacity group-hover/bar:opacity-80" style={{ height: `${(d.value / top) * (height - 24)}px`, minHeight: d.value > 0 ? 2 : 0 }} />
                <span className="num mt-1.5 h-[18px] whitespace-nowrap text-[11px] text-muted" aria-hidden="true">
                  {i % every === 0 ? d.label : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <table className="sr-only">
        <caption>{caption}</caption>
        <tbody>
          {data.map((d, i) => (
            <tr key={i}>
              <th scope="row">{d.label}</th>
              <td>{d.detail ?? formatValue(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function niceMax(v: number): number {
  if (v <= 4) return Math.max(4, Math.ceil(v / 2) * 2);
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  return (n <= 2 ? 2 : n <= 4 ? 4 : n <= 6 ? 6 : n <= 8 ? 8 : 10) * pow;
}

/** Horizontal share bars for a short list (bookings by source). */
export function ShareBars({ items, formatValue = (n) => String(n) }: { items: { label: string; value: number; detail?: string }[]; formatValue?: (n: number) => string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="flex flex-col gap-4">
      {items.map((i) => (
        <li key={i.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="text-fg">{i.label}</span>
            <span className="num font-semibold text-fg">{i.detail ?? formatValue(i.value)}</span>
          </div>
          <div className="h-2 rounded-full bg-page-alt" role="presentation">
            <div className="h-2 rounded-full bg-brand" style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
