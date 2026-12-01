import { useQuery } from '@tanstack/react-query';
import { api, P } from './api';
import type { Category } from './types';

export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: () => api.get<Category[]>(`${P}/reference/categories`), staleTime: 60 * 60_000 });
}

/** Request-based services of the home page and /services/:slug: the artwork name, the API category code and the copy. */
export const SERVICES: Record<string, { title: string; code: string; copy: string }> = {
  flight: { title: 'Aviabiletlər', code: 'FLIGHT', copy: 'Səyahət tarixlərini və istiqamətini paylaş, uyğun uçuş təklifləri al.' },
  hotel: { title: 'Otellər', code: 'HOTEL', copy: 'İstədiyin məkan və yerləşmə seçimlərinə uyğun təkliflər al.' },
  visa: { title: 'Viza', code: 'VISA', copy: 'Səfər istiqamətini paylaşaraq viza xidmətləri ilə bağlı məlumat al.' },
  insurance: { title: 'Sığorta', code: 'INSURANCE', copy: 'Səfərinə uyğun sığorta təklifləri üçün sorğu yarat.' },
  transfer: { title: 'Transfer', code: 'TRANSFER', copy: 'Gediş və çatış məlumatlarını paylaş, transfer təklifləri al.' },
  'car-rental': { title: 'Avtomobil icarəsi', code: 'CAR_RENTAL', copy: 'İcarə tarixləri və ehtiyaclarına uyğun seçimləri öyrən.' },
  'custom-tour': { title: 'Fərdi turlar', code: 'CUSTOM_TOUR', copy: 'Öz planına uyğun fərdi səyahət təklifləri al.' },
};

/** The ten service categories of the home page. Catalog ones open the tour list, the others a request page. */
export const HOME_CATEGORIES: { name: string; image: string; to: string }[] = [
  { name: 'Xarici turlar', image: 'international', to: '/tours?category=INTERNATIONAL_TOUR' },
  { name: 'Daxili turlar', image: 'domestic', to: '/tours?category=DOMESTIC_TOUR' },
  { name: 'Aviabiletlər', image: 'flight', to: '/services/flight' },
  { name: 'Otellər', image: 'hotel', to: '/services/hotel' },
  { name: 'Viza', image: 'visa', to: '/services/visa' },
  { name: 'Sığorta', image: 'insurance', to: '/services/insurance' },
  { name: 'Transfer', image: 'transfer', to: '/services/transfer' },
  { name: 'Avtomobil icarəsi', image: 'car-rental', to: '/services/car-rental' },
  { name: 'Ekskursiyalar', image: 'excursion', to: '/tours?category=EXCURSION' },
  { name: 'Fərdi turlar', image: 'custom-tour', to: '/services/custom-tour' },
];

/** A photo for every destination: the cover of the first tour that goes there (tours carry the photos, destinations do not). */
export function useCityCovers() {
  return useQuery({
    queryKey: ['city-covers'],
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const page = await api.get<{ items: { city: string | null; country: string; coverFileId: string | null }[] }>(`${P}/tours`, { size: 50 });
      const byPlace: Record<string, string> = {};
      for (const t of page.items) if (t.coverFileId) for (const k of [t.city, t.country]) if (k && !byPlace[k]) byPlace[k] = t.coverFileId;
      return byPlace;
    },
  });
}
