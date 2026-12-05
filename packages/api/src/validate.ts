export const EMAIL_HINT = 'E-poçt ünvanı düzgün deyil. Nümunə: ad@mail.com';

const LOCAL = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
const DOMAIN = /^([A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?\.)+[A-Za-z]{2,}$/;

/** Empty is fine here (whether the field is required is the form's decision); anything else must look like a real address. */
export function emailIssue(value: string | null | undefined): string | null {
  const t = (value ?? '').trim();
  if (!t) return null;
  const parts = t.split('@');
  return parts.length === 2 && LOCAL.test(parts[0]!) && DOMAIN.test(parts[1]!) ? null : EMAIL_HINT;
}

/** Domains people commonly mistype: the address is well formed, so we only ask, never block. */
const TYPOS: Record<string, string> = {
  'gmail.con': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com', 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gmail.comm': 'gmail.com',
  'mail.ry': 'mail.ru', 'mail.ri': 'mail.ru', 'hotmail.con': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'yahoo.con': 'yahoo.com', 'yaho.com': 'yahoo.com', 'outlook.con': 'outlook.com', 'box.ar': 'box.az',
};

export function emailSuggestion(value: string | null | undefined): string | null {
  const [local, domain, rest] = (value ?? '').trim().split('@');
  if (!local || !domain || rest !== undefined) return null;
  const fixed = TYPOS[domain.toLowerCase()];
  return fixed ? `${local}@${fixed}` : null;
}
