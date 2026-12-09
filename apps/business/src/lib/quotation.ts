import { api, B } from './api';
import { saveBlob } from './download';

/** Fetches the server-made PDF of an offer with the signed-in user's token. */
async function fetchPdf(id: string): Promise<{ blob: Blob; filename: string }> {
  const { blob, filename } = await api.download(`${B}/quotations/${id}/pdf`);
  return { blob: new Blob([blob], { type: 'application/pdf' }), filename: filename || 'teklif.pdf' };
}

export async function downloadQuotationPdf(id: string): Promise<void> {
  const { blob, filename } = await fetchPdf(id);
  saveBlob(blob, filename);
}

/**
 * Shows the PDF in a new tab. The tab is opened on the click itself (browsers block popups opened after an await),
 * then pointed at the file once it arrives. If the tab was blocked the file is saved instead.
 */
export async function previewQuotationPdf(id: string): Promise<void> {
  const tab = window.open('', '_blank');
  try {
    const { blob, filename } = await fetchPdf(id);
    if (!tab) return saveBlob(blob, filename);
    const url = URL.createObjectURL(blob);
    tab.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (e) {
    tab?.close();
    throw e;
  }
}

/** wa.me wants country code + digits only. Local Azerbaijani numbers (050..., 50...) get 994 in front. */
export function whatsappNumber(phone: string | null | undefined): string | null {
  const digits = (phone ?? '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('994')) return digits;
  if (digits.startsWith('0') && digits.length === 10) return `994${digits.slice(1)}`;
  if (digits.length === 9) return `994${digits}`;
  return digits;
}

export function whatsappLink(phone: string | null | undefined, text: string): string {
  const n = whatsappNumber(phone);
  return `https://wa.me/${n ?? ''}?text=${encodeURIComponent(text)}`;
}

export function offerMessage(o: { customerName: string; brandName: string; title: string; validUntil: string | null }, url: string, formatDate: (d: string) => string): string {
  const until = o.validUntil ? ` Təklif ${formatDate(o.validUntil)} tarixinədək etibarlıdır.` : '';
  return `Salam ${o.customerName}, ${o.brandName} sizin üçün "${o.title}" təklifini hazırladı. Variantlara baxmaq və cavab vermək üçün keçid: ${url}${until}`;
}
