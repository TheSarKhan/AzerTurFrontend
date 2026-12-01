import type { CSSProperties } from 'react';

/**
 * The AzTrip logo, drawn from the approved artwork (assets/aztrip-logo-color.svg).
 * The mark is inline SVG; the word is real text so it uses the page's own Plus Jakarta Sans
 * (an SVG loaded through <img> cannot use web fonts and would fall back to Arial).
 *
 * `height` is the height of the artwork's 48-unit box in pixels; every measurement below scales with it.
 */
const PATHS = [
  { fill: '#F97316', d: 'M3 35.8 19.3 7.5a5.3 5.3 0 0 1 9.2 0l4.1 7.2-5.6 3.2-3.1-5.4L11.5 34h9.1l-3.4 6H5.4a2.8 2.8 0 0 1-2.4-4.2Z' },
  { fill: '#C2410C', d: 'm24.9 28.6 5.8-3.4 8.9 15.4H29.2l-4.3-7.4-3.9 6.8h-7l6-10.4a3.4 3.4 0 0 1 4.9-1Z' },
  { fill: '#F97316', d: 'm32.3 17.3 11.9-3.2-3.2 11.9-2.7-2.7-8 4.6-2.5-4.4 8-4.6-3.5-1.6Z' },
] as const;

export type LogoTone = 'default' | 'white' | 'mono';

export function LogoMark({ height = 32, tone = 'default', className, style }: { height?: number; tone?: LogoTone; className?: string; style?: CSSProperties }) {
  const k = height / 48;
  const mono = tone === 'mono' ? '#18212F' : null;
  return (
    <svg viewBox="2 4.5 43 37.5" width={43 * k} height={37.5 * k} role="img" aria-label="AzTrip" className={className} style={{ flexShrink: 0, ...style }}>
      {PATHS.map((p, i) => (
        <path key={i} fill={mono ?? p.fill} d={p.d} />
      ))}
    </svg>
  );
}

/** Mark plus the word. `tone="white"` is for dark backgrounds, `tone="mono"` for one-colour print. */
export function Logo({ height = 32, tone = 'default', className, style }: { height?: number; tone?: LogoTone; className?: string; style?: CSSProperties }) {
  const k = height / 48;
  return (
    <span className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: 13 * k, lineHeight: 1, ...style }}>
      <LogoMark height={height} tone={tone} />
      <span style={{ fontSize: 31 * k, fontWeight: 800, letterSpacing: `${-1.7 * k}px`, color: tone === 'white' ? '#FFFFFF' : '#18212F', whiteSpace: 'nowrap', fontFamily: 'inherit' }}>AzTrip</span>
    </span>
  );
}
