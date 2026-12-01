import { Logo as BrandLogo, LogoMark as BrandMark } from '@aztrip/brand';

/** The approved AzTrip logo (see packages/brand). `size` is kept as the old height prop; `variant` maps to the logo tone. */
export function LogoMark({ size = 32, className, mono }: { size?: number; className?: string; mono?: 'dark' | 'white' }) {
  return <BrandMark height={size * 1.2} tone={mono === 'dark' ? 'mono' : 'default'} className={className} />;
}

export function Logo({ variant = 'default', className, size = 32 }: { variant?: 'default' | 'white' | 'mono'; className?: string; size?: number }) {
  return <BrandLogo height={size * 1.2} tone={variant} className={className} />;
}
