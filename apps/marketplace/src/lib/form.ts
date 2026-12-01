import { isApiError } from '@aztrip/api';

/** Field errors of a failed request, keyed by the API field name. */
export function fieldErrors(e: unknown): Record<string, string> {
  return isApiError(e) ? { ...e.fields } : {};
}

/** `050 123 45 67` → `+994501234567`; anything that cannot be a phone number is returned as typed so the server can explain. */
export function phoneIssue(value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  const digits = v.replace(/\D/g, '');
  return /^\+?[\d\s()\-]+$/.test(v) && digits.length >= 9 && digits.length <= 15 ? null : 'Telefon nömrəsi düzgün deyil';
}
