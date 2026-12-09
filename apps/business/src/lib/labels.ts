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

export const bookingStatusTone: Record<string, Tone> = {
  NEW: 'info', PENDING_CONFIRMATION: 'warning', CONFIRMED: 'success', IN_PROGRESS: 'info', COMPLETED: 'success', CANCELLED: 'neutral', REJECTED: 'danger', EXPIRED: 'neutral',
};

export const quotationStatusLabels: Record<string, { label: string; tone: Tone }> = {
  DRAFT: { label: 'Qaralama', tone: 'neutral' },
  SENT: { label: 'Göndərilib', tone: 'info' },
  VIEWED: { label: 'Baxılıb', tone: 'info' },
  ACCEPTED: { label: 'Qəbul edilib', tone: 'success' },
  REJECTED: { label: 'Rədd edilib', tone: 'danger' },
  EXPIRED: { label: 'Vaxtı bitib', tone: 'warning' },
  CONVERTED: { label: 'Rezervasiyaya çevrilib', tone: 'success' },
};

export const paymentStatusLabels: Record<string, { label: string; tone: Tone }> = {
  UNPAID: { label: 'Ödənilməyib', tone: 'warning' },
  PARTIALLY_PAID: { label: 'Qismən ödənilib', tone: 'info' },
  PAID: { label: 'Ödənilib', tone: 'success' },
  REFUND_PENDING: { label: 'Qaytarma gözləyir', tone: 'warning' },
  PARTIALLY_REFUNDED: { label: 'Qismən qaytarılıb', tone: 'neutral' },
  REFUNDED: { label: 'Qaytarılıb', tone: 'neutral' },
};

export const bookingSources: [string, string][] = [
  ['MARKETPLACE', 'Marketplace'], ['PHONE', 'Telefon'], ['INSTAGRAM', 'Instagram'], ['WHATSAPP', 'WhatsApp'], ['OFFICE', 'Ofis'], ['TRAVEL_REQUEST', 'Müraciət'], ['QUOTATION', 'Təklif'], ['OTHER', 'Digər'],
];
export const sourceLabel = (v: string) => bookingSources.find(([k]) => k === v)?.[1] ?? v;

export const paymentMethods: [string, string][] = [['CASH', 'Nağd'], ['BANK_TRANSFER', 'Bank köçürməsi'], ['CARD_POS', 'Kart (POS)'], ['OTHER', 'Digər']];
export const methodLabel = (v: string | null) => paymentMethods.find(([k]) => k === v)?.[1] ?? v ?? '';

export const bookingActionLabels: Record<string, { label: string; confirmTitle: string; needsReason: boolean; destructive?: boolean }> = {
  ACKNOWLEDGE: { label: 'Baxışa götür', confirmTitle: 'Rezervasiya baxışa götürülsün?', needsReason: false },
  CONFIRM: { label: 'Təsdiq et', confirmTitle: 'Rezervasiya təsdiqlənsin?', needsReason: false },
  REJECT: { label: 'Rədd et', confirmTitle: 'Rezervasiya rədd edilsin?', needsReason: true, destructive: true },
  CANCEL: { label: 'Ləğv et', confirmTitle: 'Rezervasiya ləğv edilsin?', needsReason: true, destructive: true },
  START: { label: 'Səyahət başladı', confirmTitle: 'Səyahət başladı kimi qeyd edilsin?', needsReason: false },
  COMPLETE: { label: 'Tamamla', confirmTitle: 'Rezervasiya tamamlansın?', needsReason: false },
};

export const bookingDocKinds: [string, string][] = [['CONTRACT', 'Müqavilə'], ['TICKET', 'Bilet'], ['VOUCHER', 'Voucher'], ['VISA', 'Viza'], ['INSURANCE', 'Sığorta'], ['INVOICE', 'Hesab-faktura'], ['OTHER', 'Digər']];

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

export const companyStatusExplain: Record<string, string> = {
  DRAFT: 'Qeydiyyat tamamlanmayıb. Aşağıdakı bəndləri doldurub yoxlamaya göndərin. Təsdiqə qədər elan yayımlamaq mümkün deyil.',
  PENDING_REVIEW: 'Qeydiyyatınız yoxlama növbəsindədir. Nəticə e-poçtla və bildirişlə gələcək.',
  UNDER_REVIEW: 'Qeydiyyatınız hazırda yoxlanılır.',
  REVISION_REQUIRED: 'Yoxlama zamanı düzəliş tələb olundu. Qeyd olunanları düzəldib yenidən göndərin.',
  APPROVED: 'Şirkət təsdiqlənib. Elanlarınızı yayımlaya bilərsiniz.',
  REJECTED: 'Qeydiyyat rədd edilib. Səbəb üçün dəstək ilə əlaqə saxlayın.',
  SUSPENDED: 'Şirkət hesabı müvəqqəti dayandırılıb. Elanlar marketplace-də görünmür.',
  DEACTIVATED: 'Şirkət hesabı deaktiv edilib.',
};

export const companyStatusTone: Record<string, Tone> = {
  DRAFT: 'neutral', PENDING_REVIEW: 'warning', UNDER_REVIEW: 'warning', REVISION_REQUIRED: 'warning', APPROVED: 'success', REJECTED: 'danger', SUSPENDED: 'danger', DEACTIVATED: 'neutral',
};

export const documentKinds: [string, string][] = [
  ['VOEN_CERTIFICATE', 'VÖEN şəhadətnaməsi'], ['LICENSE', 'Lisenziya'], ['CHARTER', 'Nizamnamə'], ['ID_COPY', 'Şəxsiyyət vəsiqəsi'], ['BANK_LETTER', 'Bank məktubu'], ['OTHER', 'Digər'],
];

export const documentStatus: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: 'Gözləyir', tone: 'warning' },
  ACCEPTED: { label: 'Qəbul edilib', tone: 'success' },
  REJECTED: { label: 'Rədd edilib', tone: 'danger' },
};

export const activityTypes: [string, string][] = [['TRAVEL_AGENCY', 'Turizm agentliyi'], ['TOUR_OPERATOR', 'Tur operator'], ['HOTEL', 'Otel'], ['TRANSPORT', 'Nəqliyyat'], ['GUIDE', 'Bələdçi'], ['OTHER', 'Digər']];

export const customerSources: [string, string][] = [
  ['MARKETPLACE', 'Marketplace'], ['PHONE', 'Telefon'], ['INSTAGRAM', 'Instagram'], ['WHATSAPP', 'WhatsApp'], ['OFFICE', 'Ofis'], ['TRAVEL_REQUEST', 'Müraciət'], ['QUOTATION', 'Təklif'], ['OTHER', 'Digər'],
];

export const leadStatus: Record<string, { label: string; tone: Tone }> = {
  NEW: { label: 'Yeni', tone: 'info' },
  CONTACTED: { label: 'Əlaqə saxlanılıb', tone: 'info' },
  REQUIREMENTS_DEFINED: { label: 'Tələblər dəqiqləşib', tone: 'info' },
  OFFER_SENT: { label: 'Təklif göndərilib', tone: 'warning' },
  NEGOTIATION: { label: 'Danışıqlar', tone: 'warning' },
  WON: { label: 'Qazanılıb', tone: 'success' },
  LOST: { label: 'İtirilib', tone: 'neutral' },
};

export const expenseCategories: [string, string][] = [
  ['HOTEL', 'Otel'], ['FLIGHT', 'Aviabilet'], ['TRANSFER', 'Transfer'], ['GUIDE', 'Bələdçi'], ['VISA_INSURANCE', 'Viza və sığorta'], ['ADVERTISING', 'Reklam'], ['SALARY', 'Əmək haqqı'], ['RENT', 'İcarə'], ['OTHER', 'Digər'],
];
export const expenseLabel = (v: string) => expenseCategories.find(([k]) => k === v)?.[1] ?? v;

export const commissionStatus: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: 'Gözləyir', tone: 'neutral' },
  ACCRUED: { label: 'Hesablanıb', tone: 'info' },
  PARTIALLY_PAID: { label: 'Qismən ödənilib', tone: 'info' },
  PAID: { label: 'Ödənilib', tone: 'success' },
  OVERDUE: { label: 'Gecikib', tone: 'danger' },
  DISPUTED: { label: 'Mübahisəlidir', tone: 'warning' },
  REVERSED: { label: 'Ləğv edilib', tone: 'neutral' },
};

export const settlementStatus: Record<string, { label: string; tone: Tone }> = {
  DRAFT: { label: 'Qaralama', tone: 'neutral' },
  ISSUED: { label: 'Təqdim edilib', tone: 'info' },
  PARTIALLY_PAID: { label: 'Qismən ödənilib', tone: 'info' },
  PAID: { label: 'Ödənilib', tone: 'success' },
  OVERDUE: { label: 'Gecikib', tone: 'danger' },
  DISPUTED: { label: 'Mübahisəlidir', tone: 'warning' },
  CANCELLED: { label: 'Ləğv edilib', tone: 'neutral' },
};

export const memberStatus: Record<string, { label: string; tone: Tone }> = {
  ACTIVE: { label: 'Aktiv', tone: 'success' },
  INVITED: { label: 'Dəvət edilib', tone: 'warning' },
  DISABLED: { label: 'Deaktiv', tone: 'neutral' },
};

/** Permission modules in the order a manager thinks about them. */
export const permissionModules: [string, string][] = [
  ['dashboard', 'İdarə paneli'], ['services', 'Xidmətlər'], ['bookings', 'Rezervasiyalar və ödənişlər'], ['customers', 'Müştərilər'], ['leads', 'Müraciətlər və tapşırıqlar'],
  ['quotations', 'Təkliflər'], ['requests', 'Sorğular'], ['finance', 'Maliyyə'], ['reports', 'Hesabatlar'], ['employees', 'Əməkdaşlar'], ['roles', 'Rollar'], ['settings', 'Şirkət ayarları'], ['notifications', 'Bildirişlər'],
];
export const moduleLabel = (m: string) => permissionModules.find(([k]) => k === m)?.[1] ?? m;
