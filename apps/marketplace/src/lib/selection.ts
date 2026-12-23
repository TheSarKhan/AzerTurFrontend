import { useMutation } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api, P } from './api';
import type { Quote, TourDetailData } from './types';

export interface Selection { departureId: string; adults: number; children: number; infants: number; roomId: string | null; /** for a dateless service: the day the visitor would like */ wantedDate?: string | null; /** for a dateless service: the day the visitor would like to return */ wantedEndDate?: string | null }
/** Everybody on one request, infants included. The server enforces the same limit. */
export const MAX_PARTY = 9;

const key = (slug: string) => `aztrip-selection-${slug}`;

function firstOpen(tour: TourDetailData) {
  return (tour.departures.find((d) => d.departureDate && d.available > 0) ?? tour.departures[0])?.id ?? '';
}

/** What one adult (or one package) pays for this room on this date, after the tour's discount. */
export function roomPrice(tour: TourDetailData, departureId: string, roomId: string): number | null {
  const prices = (tour.departures.find((d) => d.id === departureId) ?? tour.departures[0])?.prices ?? [];
  const type = tour.priceMode === 'PER_PACKAGE' ? 'PACKAGE' : 'ADULT';
  const found = prices.find((p) => p.roomOptionId === roomId && p.passengerType === type) ?? prices.find((p) => !p.roomOptionId && p.passengerType === type);
  return found ? Math.round(found.amount * (100 - tour.discountPercent)) / 100 : null;
}

/** Choices made on the tour page follow the visitor into the booking flow (kept for the browser session). */
export function readSelection(tour: TourDetailData): Selection {
  const fallback: Selection = { departureId: firstOpen(tour), adults: 2, children: 0, infants: 0, roomId: tour.rooms[0]?.id ?? null };
  try {
    const v = JSON.parse(sessionStorage.getItem(key(tour.slug)) ?? 'null') as Selection | null;
    if (v && tour.departures.some((d) => d.id === v.departureId) && Number.isInteger(v.adults) && v.adults >= 1 && Number.isInteger(v.children) && v.children >= 0 && v.adults + v.children <= MAX_PARTY)
      return { ...v, infants: Number.isInteger(v.infants) ? Math.max(0, Math.min(v.infants, v.adults, MAX_PARTY - v.adults - v.children)) : 0, roomId: tour.rooms.some((r) => r.id === v.roomId) ? v.roomId : fallback.roomId };
  } catch {
    /* ignore a stale or blocked entry */
  }
  return fallback;
}

export function saveSelection(slug: string, v: Selection) {
  try {
    sessionStorage.setItem(key(slug), JSON.stringify(v));
  } catch {
    /* session storage blocked: the choice simply is not remembered */
  }
}

export function useSelection(tour: TourDetailData) {
  const [sel, setSel] = useState<Selection>(() => readSelection(tour));
  const update = (next: Selection) => {
    setSel(next);
    saveSelection(tour.slug, next);
  };
  return [sel, update] as const;
}

/** Live price for the current selection, calculated by the server so the visitor sees what the company will see. */
export function useQuote(tour: TourDetailData, sel: Selection) {
  const mutation = useMutation({
    mutationFn: (s: Selection) =>
      api.post<Quote>(`${P}/tours/${tour.slug}/quote`, {
        departureId: s.departureId, roomOptionId: s.roomId ?? undefined, adults: s.adults, children: s.children, infants: s.infants,
        packages: tour.priceMode === 'PER_PACKAGE' ? 1 : undefined,
      }),
  });
  const run = mutation.mutate;
  const latest = useRef(0);
  const dep = useMemo(() => `${sel.departureId}|${sel.adults}|${sel.children}|${sel.infants}|${sel.roomId}`, [sel]);
  useEffect(() => {
    if (!sel.departureId) return;
    const id = ++latest.current;
    const t = setTimeout(() => id === latest.current && run(sel), 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dep]);
  return { quote: mutation.data, loading: mutation.isPending, error: mutation.error, retry: () => run(sel) };
}
