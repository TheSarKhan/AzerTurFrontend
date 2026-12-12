import type { Tone } from '@aztrip/ui';
import { formatDate } from '@aztrip/ui';

/** Travel requests as a company sees them: nobody's contacts until the customer picks its offer. */
export interface RequestRow {
  id: string; code: string; category: string; destination: string | null; dateFrom: string | null; travelers: number; budgetMax: number | null; currency: string | null;
  requestStatus: string; assignmentStatus: string; offerStatus: string | null; createdAt: string; expiresAt: string;
}
export interface Offer {
  id: string; title: string; description: string | null; price: number; currency: string; hotelName: string | null; nights: number | null; inclusions: string | null; validUntil: string | null; status: string;
}
export interface RequestView {
  request: {
    id: string; code: string; category: string; destination: string | null; origin: string | null; dateFrom: string | null; dateTo: string | null; flexibleDays: number;
    adults: number; children: number; infants: number; budgetMin: number | null; budgetMax: number | null; currency: string | null; hotelStarsMin: number | null; mealPlan: string | null;
    extras: string | null; notes: string | null; status: string; expiresAt: string; createdAt: string;
  };
  assignmentStatus: string; myOffer: Offer | null; contactName: string | null; contactPhone: string | null; contactEmail: string | null; contactShared: boolean;
}

const OPEN = ['OPEN', 'OFFERS_RECEIVED'];
export const isOpen = (status: string, expiresAt: string) => OPEN.includes(status) && new Date(expiresAt).getTime() > Date.now();

/** One status for the company: its own offer matters more than the request's. */
export function requestState(status: string, expiresAt: string, assignment: string, offer: string | null): { label: string; tone: Tone } {
  if (offer === 'SELECTED') return { label: 'Təklifiniz seçilib', tone: 'success' };
  if (offer === 'REJECTED') return { label: 'Başqa təklif seçilib', tone: 'neutral' };
  if (assignment === 'DECLINED') return { label: 'İmtina etmisiniz', tone: 'neutral' };
  if (assignment === 'CLOSED' || !isOpen(status, expiresAt)) return { label: 'Bağlanıb', tone: 'neutral' };
  if (offer === 'SUBMITTED') return { label: 'Təklif göndərilib', tone: 'info' };
  return assignment === 'ASSIGNED' ? { label: 'Yeni', tone: 'warning' } : { label: 'Cavab gözləyir', tone: 'warning' };
}

export const dates = (from: string | null, to?: string | null) => (from ? `${formatDate(from)}${to ? ` – ${formatDate(to)}` : ''}` : '');
