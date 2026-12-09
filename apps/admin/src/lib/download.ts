/** Hands a downloaded blob to the browser as a file save. */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** "5 saat qalıb", "2 gün qalıb" or "müddət bitib" for a hold deadline. */
export function holdLeft(iso: string | null | undefined, now = Date.now()): { text: string; expired: boolean } | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return { text: 'Müddət bitib', expired: true };
  const h = Math.floor(ms / 3_600_000);
  if (h >= 48) return { text: `${Math.floor(h / 24)} gün qalıb`, expired: false };
  if (h >= 1) return { text: `${h} saat qalıb`, expired: false };
  return { text: `${Math.max(1, Math.floor(ms / 60_000))} dəq qalıb`, expired: false };
}

/** "450 ₼, 100 $" for per-currency totals; "0 ₼" when there is nothing. */
export function moneyList(list: { currency: string; amount: number }[] | undefined, fmt: (n: number, c: string) => string): string {
  const shown = (list ?? []).filter((m) => m.amount !== 0);
  return shown.length ? shown.map((m) => fmt(m.amount, m.currency)).join(', ') : fmt(0, list?.[0]?.currency ?? 'AZN');
}
