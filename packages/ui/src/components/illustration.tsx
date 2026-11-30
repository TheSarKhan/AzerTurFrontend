import { cn } from '../lib/cn';

const files = import.meta.glob<string>('../assets/illustrations/*.webp', { eager: true, query: '?url', import: 'default' });
const urls: Record<string, string> = {};
for (const [path, url] of Object.entries(files)) urls[path.split('/').pop()!.replace('.webp', '')] = url;

export type IllustrationName =
  | 'hero-travel' | 'hero-landscape' | 'auth-travel' | 'onboarding-business' | 'travel-request' | 'booking-success' | 'error-404'
  | 'campaign-summer' | 'campaign-winter'
  | 'empty-bookings' | 'empty-customers' | 'empty-search' | 'empty-favorites'
  | 'category-international' | 'category-domestic' | 'category-flight' | 'category-hotel' | 'category-visa'
  | 'category-insurance' | 'category-transfer' | 'category-car-rental' | 'category-excursion' | 'category-custom-tour';

export function illustrationUrl(name: IllustrationName): string {
  return urls[name] ?? '';
}

/** Decorative 3D artwork. Always aria-hidden: the heading next to it carries the meaning. */
export function Illustration({ name, className, eager, width, height }: { name: IllustrationName; className?: string; eager?: boolean; width?: number; height?: number }) {
  return <img src={illustrationUrl(name)} alt="" width={width} height={height} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} className={cn('select-none object-contain', className)} />;
}
