import { cn } from '../lib/cn';

/** Working mark until the final logo is approved: flat orange symbol plus a charcoal wordmark. */
export function LogoMark({ size = 32, className, mono }: { size?: number; className?: string; mono?: 'dark' | 'white' }) {
  const tile = mono === 'dark' ? '#18212f' : mono === 'white' ? '#ffffff' : '#f97316';
  const glyph = mono === 'white' ? '#18212f' : '#ffffff';
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role="img" aria-label="AzTrip" className={cn('shrink-0', className)}>
      <rect width="32" height="32" rx="8" fill={tile} />
      <path d="M7 24 16 7l9 17h-5.2L16 16.4 12.2 24H7Z" fill={glyph} />
      <circle cx="16" cy="22.6" r="2.1" fill={glyph} />
    </svg>
  );
}

export function Logo({ variant = 'default', className, size = 32 }: { variant?: 'default' | 'white' | 'mono'; className?: string; size?: number }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} mono={variant === 'white' ? 'white' : variant === 'mono' ? 'dark' : undefined} />
      <span className={cn('text-[22px] font-extrabold tracking-[-0.04em]', variant === 'white' ? 'text-white' : 'text-fg')} style={{ fontSize: size * 0.69 }}>
        AzTrip
      </span>
    </span>
  );
}
