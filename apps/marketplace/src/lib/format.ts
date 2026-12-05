const SYMBOL: Record<string, string> = { AZN: '₼', USD: '$', EUR: '€' };
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];

/** `1 180` (non-breaking space as the thousands separator), decimals after a comma. */
function number(n: number, decimals: number): string {
  const [int, frac] = Math.abs(n).toFixed(decimals).split('.');
  return `${n < 0 ? '-' : ''}${int!.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0')}${frac ? `,${frac}` : ''}`;
}

/** `180 ₼`; whole amounts show without decimals, others with two. */
export function money(amount: number, currency = 'AZN'): string {
  return `${number(amount, Number.isInteger(amount) ? 0 : 2)}\u00A0${SYMBOL[currency] ?? currency}`;
}
export const currencySymbol = (c: string) => SYMBOL[c] ?? c;

function parse(iso: string): Date | null {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  return Number.isNaN(d.getTime()) ? null : d;
}
/** Month names are written out because browsers do not ship Azerbaijani month names reliably. */
export function dateLong(iso: string | null | undefined): string {
  const d = iso ? parse(iso) : null;
  return d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : '';
}
export function dateTime(iso: string | null | undefined): string {
  const d = iso ? parse(iso) : null;
  return d ? `${dateLong(iso)}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : '';
}

export function duration(days: number, nights: number): string {
  return nights > 0 ? `${days} gün / ${nights} gecə` : `${days} gün`;
}

const MEALS: Record<string, string> = { RO: 'Yeməksiz', BB: 'Səhər yeməyi', HB: 'Yarım pansiyon', FB: 'Tam pansiyon', AI: 'Hər şey daxil', UAI: 'Ultra hər şey daxil' };
export const mealLabel = (code: string | null | undefined): string => (code ? (MEALS[code] ?? code) : 'Daxil deyil');
export const MEAL_OPTIONS: [string, string][] = [['BB', 'Səhər yeməyi'], ['HB', 'Yarım pansiyon'], ['FB', 'Tam pansiyon'], ['AI', 'Hər şey daxil']];

/** `2 böyük, 1 uşaq, 1 körpə`: zero groups are left out. */
export const paxText = (adults: number, children = 0, infants = 0): string => [`${adults} böyük`, children ? `${children} uşaq` : null, infants ? `${infants} körpə` : null].filter(Boolean).join(', ');

export const placeLabel = (city: string | null | undefined, country: string): string => (city ? `${city}, ${country}` : country);

export const BOOKING_STATUS: Record<string, string> = {
  NEW: 'Sorğu göndərildi', PENDING_CONFIRMATION: 'Təsdiq gözlənilir', CONFIRMED: 'Təsdiqləndi', IN_PROGRESS: 'Səyahət davam edir', COMPLETED: 'Tamamlandı',
  CANCELLED: 'Ləğv edildi', REJECTED: 'Şirkət tərəfindən rədd edildi', EXPIRED: 'Müddəti bitdi',
};
export const PAYMENT_STATUS: Record<string, string> = {
  UNPAID: 'Ödəniş edilməyib', PARTIALLY_PAID: 'Qismən ödənilib', PAID: 'Ödənilib', REFUND_PENDING: 'Geri qaytarma gözlənilir', PARTIALLY_REFUNDED: 'Qismən qaytarılıb', REFUNDED: 'Geri qaytarılıb',
};
export const REQUEST_STATUS: Record<string, string> = { OPEN: 'Təkliflər gözlənilir', OFFERS_RECEIVED: 'Təkliflər gəlib', CONVERTED: 'Təklif seçilib', CLOSED: 'Bağlanıb', EXPIRED: 'Müddəti bitib' };
