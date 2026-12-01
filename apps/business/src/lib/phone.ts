/** Same rule of thumb as the server: 9 to 15 digits. The server stays the authority (it normalises to +994...). */
export const PHONE_HINT = 'Telefon nömrəsi düzgün deyil. Nümunə: +994 50 123 45 67';

export function phoneIssue(value: string | null | undefined): string | null {
  const t = (value ?? '').trim();
  if (!t) return null;
  const digits = t.replace(/\D/g, '');
  return digits.length >= 9 && digits.length <= 15 && /^[+\d\s()\-.]+$/.test(t) ? null : PHONE_HINT;
}
