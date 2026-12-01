const SYMBOLS: Record<string, string> = { AZN: '₼', USD: '$', EUR: '€' };

export const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'] as const;
export const MONTHS_GENITIVE = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'] as const;
export const WEEKDAYS_SHORT = ['B.e.', 'Ç.a.', 'Çər.', 'C.a.', 'Cümə', 'Şən.', 'Baz.'] as const;

/** Groups digits with a no-break space (U+00A0, visible in every font) and uses a decimal comma, independent of the browser locale. */
function groupNumber(n: number, digits: number): string {
  const [int = '0', frac] = Math.abs(n).toFixed(digits).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  return `${n < 0 ? '−' : ''}${grouped}${frac ? `,${frac}` : ''}`;
}

/** 1 234,50 ₼ — grouping with a space, decimal comma, symbol after the amount. */
export function formatMoney(amount: number | string | null | undefined, currency = 'AZN', opts: { fraction?: 'auto' | 0 | 2 } = {}): string {
  if (amount === null || amount === undefined || amount === '') return '—';
  const n = typeof amount === 'string' ? Number(amount) : amount;
  if (!Number.isFinite(n)) return '—';
  const fraction = opts.fraction ?? 'auto';
  const digits = fraction === 'auto' ? (Number.isInteger(n) ? 0 : 2) : fraction;
  return `${groupNumber(n, digits)}\u00a0${SYMBOLS[currency] ?? currency}`;
}

export function formatNumber(n: number | null | undefined): string {
  return n === null || n === undefined ? '—' : groupNumber(n, Number.isInteger(n) ? 0 : 2);
}

/** ISO date (yyyy-MM-dd) or Date to "12 dekabr 2026". */
export function formatDate(value: string | Date | null | undefined, withYear = true): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? parseIsoDate(value) : value;
  if (!d || Number.isNaN(d.getTime())) return '—';
  const month = MONTHS_GENITIVE[d.getMonth()] ?? '';
  return withYear ? `${d.getDate()} ${month} ${d.getFullYear()}` : `${d.getDate()} ${month}`;
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${formatDate(d)}, ${hh}:${mm}`;
}

export function formatDateRange(from: string | null | undefined, to: string | null | undefined): string {
  if (!from) return '—';
  const a = parseIsoDate(from);
  const b = to ? parseIsoDate(to) : null;
  if (!a) return '—';
  if (!b || a.getTime() === b.getTime()) return formatDate(a);
  if (a.getFullYear() === b.getFullYear()) return `${formatDate(a, false)} – ${formatDate(b)}`;
  return `${formatDate(a)} – ${formatDate(b)}`;
}

/** "2 gün / 1 gecə". */
export function formatDuration(days?: number | null, nights?: number | null): string {
  if (!days) return '';
  return nights === null || nights === undefined ? `${days} gün` : `${days} gün / ${nights} gecə`;
}

export function parseIsoDate(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

export function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function plural(n: number, one: string, many = one): string {
  return n === 1 ? one : many;
}
