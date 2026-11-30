import type { Tone } from '@aztrip/ui';

export const sourceLabels: Record<string, string> = {
  MARKETPLACE: 'Marketplace',
  TRAVEL_REQUEST: 'Səyahət sorğusu',
  PHONE: 'Telefon',
  INSTAGRAM: 'Instagram',
  WHATSAPP: 'WhatsApp',
  OFFICE: 'Ofis',
  QUOTATION: 'Təklif',
  OTHER: 'Digər',
};

export const companyStatusLabels: Record<string, string> = {
  DRAFT: 'Qaralama',
  PENDING_REVIEW: 'Yoxlama gözləyir',
  UNDER_REVIEW: 'Yoxlanılır',
  REVISION_REQUIRED: 'Düzəliş tələb olunur',
  APPROVED: 'Təsdiqlənib',
  REJECTED: 'Rədd edilib',
  SUSPENDED: 'Dayandırılıb',
  DEACTIVATED: 'Deaktiv edilib',
};

export const activityLabels: Record<string, string> = {
  'booking.created': 'Yeni rezervasiya',
  'booking.status': 'Status dəyişdi',
  'booking.payment': 'Ödəniş qeyd olundu',
  'booking.refund': 'Qaytarma',
  'lead.created': 'Yeni müraciət',
};

export const bookingStatusLabels: Record<string, string> = {
  NEW: 'Yeni',
  PENDING_CONFIRMATION: 'Təsdiq gözləyir',
  CONFIRMED: 'Təsdiqlənib',
  IN_PROGRESS: 'Davam edir',
  COMPLETED: 'Tamamlanıb',
  CANCELLED: 'Ləğv edilib',
  REJECTED: 'Rədd edilib',
  EXPIRED: 'Müddəti bitib',
};

export const tourStatus: Record<string, { label: string; tone: Tone }> = {
  DRAFT: { label: 'Qaralama', tone: 'neutral' },
  PENDING_REVIEW: { label: 'Yoxlamada', tone: 'warning' },
  REVISION_REQUIRED: { label: 'Düzəliş tələb olunur', tone: 'warning' },
  PUBLISHED: { label: 'Yayımda', tone: 'success' },
  REJECTED: { label: 'Rədd edilib', tone: 'danger' },
  PAUSED: { label: 'Dayandırılıb', tone: 'neutral' },
  SOLD_OUT: { label: 'Yerlər tükənib', tone: 'info' },
  EXPIRED: { label: 'Müddəti bitib', tone: 'neutral' },
  ARCHIVED: { label: 'Arxivdə', tone: 'neutral' },
};

export const mealPlans: [string, string][] = [
  ['NONE', 'Yoxdur'], ['RO', 'RO: yalnız yerləşmə'], ['BB', 'BB: səhər yeməyi'], ['HB', 'HB: yarımpansion'], ['FB', 'FB: tam pansion'], ['AI', 'AI: hər şey daxil'], ['UAI', 'UAI: ultra hər şey daxil'],
];
