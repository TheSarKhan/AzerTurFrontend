import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { api, P } from '../lib/api';

const DIR = '../../../../node_modules/country-flag-icons/3x2/';
// Each flag stays a separate file, so the browser downloads only the ones on screen.
const FILES = import.meta.glob<string>('../../../../node_modules/country-flag-icons/3x2/*.svg', { query: '?url&no-inline', import: 'default', eager: true });

/** The flag of a country given by its Azerbaijani name, as tours and destinations carry it, or by its two-letter code. */
export function Flag({ country, code: known, alt = '', fallback = null }: { country?: string; code?: string; alt?: string; fallback?: ReactNode }) {
  const countries = useQuery({
    queryKey: ['country-codes'],
    queryFn: () => api.get<{ code: string; nameAz: string }[]>(`${P}/reference/countries`),
    staleTime: 60 * 60_000,
  });
  const code = known ?? countries.data?.find((c) => c.nameAz === country)?.code;
  const src = code ? FILES[`${DIR}${code.toUpperCase()}.svg`] : undefined;
  return src ? <img className="flag" loading="lazy" src={src} alt={alt} title={alt || undefined} /> : <>{fallback}</>;
}
