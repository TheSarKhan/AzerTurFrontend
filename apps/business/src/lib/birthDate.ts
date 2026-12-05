import { toIsoDate } from '@aztrip/ui';

/** Same limits as the server: a customer is an adult, a traveller may be a baby; nobody is older than 120. */
export const CUSTOMER_MIN_AGE = 18;

const yearsAgo = (n: number): string => {
  const d = new Date();
  return toIsoDate(new Date(d.getFullYear() - n, d.getMonth(), d.getDate()));
};

export const birthLimits = (minAge = 0) => ({ min: yearsAgo(120), max: yearsAgo(minAge) });

export function birthDateIssue(value: string | null | undefined, minAge = 0): string | null {
  if (!value) return null;
  const { min, max } = birthLimits(minAge);
  if (value > max) return minAge > 0 ? `Müştəri ən azı ${minAge} yaşında olmalıdır` : 'Doğum tarixi gələcəkdə ola bilməz';
  return value < min ? 'Doğum tarixi düzgün deyil' : null;
}
