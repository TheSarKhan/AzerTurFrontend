/** ISO 13616 mod-97 check, the same rule the server applies. Azerbaijani IBANs have exactly 28 characters. */
export function validIban(raw: string): boolean {
  const iban = raw.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  if (iban.startsWith('AZ') && iban.length !== 28) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let rem = 0;
  for (const ch of rearranged) {
    const v = /\d/.test(ch) ? ch : String(ch.charCodeAt(0) - 55);
    for (const d of v) rem = (rem * 10 + Number(d)) % 97;
  }
  return rem === 1;
}

export const formatIban = (raw: string) => raw.replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim();
