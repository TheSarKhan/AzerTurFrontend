import { useQuery } from '@tanstack/react-query';
import type { City, Country, Currency, ServiceCategory } from '@aztrip/api';
import { api, P } from './api';

const stale = 3_600_000;

export const useCategories = () => useQuery({ queryKey: ['ref', 'categories'], queryFn: () => api.get<ServiceCategory[]>(`${P}/reference/categories`), staleTime: stale });
export const useCountries = () => useQuery({ queryKey: ['ref', 'countries'], queryFn: () => api.get<Country[]>(`${P}/reference/countries`), staleTime: stale });
export const useCities = (countryId?: string | null) =>
  useQuery({ queryKey: ['ref', 'cities', countryId ?? 'all'], queryFn: () => api.get<City[]>(`${P}/reference/cities`, { countryId }), staleTime: stale });
export const useCurrencies = () => useQuery({ queryKey: ['ref', 'currencies'], queryFn: () => api.get<Currency[]>(`${P}/reference/currencies`), staleTime: stale });

/** Public image URL for an uploaded file id. */
export const fileUrl = (id: string | null | undefined) => (id ? `${import.meta.env.VITE_API_URL ?? ''}${P}/files/${id}` : null);
