import type { Tone } from '@aztrip/ui';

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

export const companyStatusTones: Record<string, Tone> = {
  DRAFT: 'neutral',
  PENDING_REVIEW: 'warning',
  UNDER_REVIEW: 'info',
  REVISION_REQUIRED: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  SUSPENDED: 'danger',
  DEACTIVATED: 'neutral',
};

export const documentKinds: Record<string, string> = {
  VOEN_CERTIFICATE: 'VÖEN şəhadətnaməsi',
  LICENSE: 'Lisenziya',
  CHARTER: 'Nizamnamə',
  ID_COPY: 'Şəxsiyyət vəsiqəsi',
  BANK_LETTER: 'Bank məktubu',
  OTHER: 'Digər',
};

export const documentStatus: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: 'Gözləyir', tone: 'warning' },
  ACCEPTED: { label: 'Qəbul edilib', tone: 'success' },
  REJECTED: { label: 'Rədd edilib', tone: 'danger' },
};

export const activityTypes: Record<string, string> = {
  TRAVEL_AGENCY: 'Turizm agentliyi',
  TOUR_OPERATOR: 'Tur operator',
  HOTEL: 'Otel',
  TRANSPORT: 'Nəqliyyat',
  GUIDE: 'Bələdçi',
  OTHER: 'Digər',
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

export const paymentStatusLabels: Record<string, { label: string; tone: Tone }> = {
  UNPAID: { label: 'Ödənilməyib', tone: 'warning' },
  PARTIALLY_PAID: { label: 'Qismən ödənilib', tone: 'info' },
  PAID: { label: 'Ödənilib', tone: 'success' },
  REFUND_PENDING: { label: 'Qaytarma gözləyir', tone: 'warning' },
  PARTIALLY_REFUNDED: { label: 'Qismən qaytarılıb', tone: 'neutral' },
  REFUNDED: { label: 'Qaytarılıb', tone: 'neutral' },
};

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

export const moderationStatusLabels: Record<string, string> = {
  PENDING: 'Gözləyir',
  APPROVED: 'Təsdiqlənib',
  REVISION_REQUIRED: 'Düzəliş tələb olunur',
  REJECTED: 'Rədd edilib',
};

export const moderationStatusTone: Record<string, Tone> = { PENDING: 'warning', APPROVED: 'success', REVISION_REQUIRED: 'warning', REJECTED: 'danger' };

export const tourStatusLabels: Record<string, string> = {
  DRAFT: 'Qaralama',
  PENDING_REVIEW: 'Yoxlamadadır',
  REVISION_REQUIRED: 'Düzəliş tələb olunur',
  PUBLISHED: 'Yayımda',
  REJECTED: 'Rədd edilib',
  PAUSED: 'Dayandırılıb',
  SOLD_OUT: 'Yerlər bitib',
  EXPIRED: 'Müddəti bitib',
  ARCHIVED: 'Arxivdə',
};

export const requestStatusLabels: Record<string, string> = {
  OPEN: 'Açıq',
  OFFERS_RECEIVED: 'Təklif gəlib',
  OFFER_SELECTED: 'Təklif seçilib',
  CONVERTED: 'Rezervasiyaya çevrilib',
  CLOSED: 'Bağlanıb',
  EXPIRED: 'Müddəti bitib',
};

export const requestStatusTone: Record<string, Tone> = { OPEN: 'info', OFFERS_RECEIVED: 'warning', OFFER_SELECTED: 'success', CONVERTED: 'success', CLOSED: 'neutral', EXPIRED: 'neutral' };

export const requestCategoryLabels: Record<string, string> = {
  HOTEL: 'Otel', FLIGHT: 'Aviabilet', INTERNATIONAL_TOUR: 'Xarici tur', DOMESTIC_TOUR: 'Daxili tur', TRANSFER: 'Transfer', VISA: 'Viza', INSURANCE: 'Sığorta', OTHER: 'Digər',
};

export const offerStatusLabels: Record<string, string> = { SUBMITTED: 'Göndərilib', SELECTED: 'Seçilib', REJECTED: 'Rədd edilib', WITHDRAWN: 'Geri çəkilib', EXPIRED: 'Müddəti bitib' };

export const ticketStatusLabels: Record<string, string> = {
  NEW: 'Yeni',
  IN_REVIEW: 'Baxılır',
  WAITING_COMPANY: 'Şirkətin cavabı gözlənilir',
  WAITING_CUSTOMER: 'Müştərinin cavabı gözlənilir',
  RESOLVED: 'Həll olunub',
  CLOSED: 'Bağlanıb',
};

export const ticketStatusTone: Record<string, Tone> = { NEW: 'info', IN_REVIEW: 'warning', WAITING_COMPANY: 'warning', WAITING_CUSTOMER: 'neutral', RESOLVED: 'success', CLOSED: 'neutral' };

export const ticketCategoryLabels: Record<string, string> = { GENERAL: 'Ümumi', BOOKING: 'Rezervasiya', COMPLAINT: 'Şikayət', TECHNICAL: 'Texniki', BILLING: 'Ödəniş', OTHER: 'Digər' };

export const requesterTypeLabels: Record<string, string> = { CUSTOMER: 'Müştəri', BUSINESS: 'Şirkət', GUEST: 'Qonaq' };

export const commissionStatusLabels: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: 'Gözləyir', tone: 'neutral' },
  ACCRUED: { label: 'Hesablanıb', tone: 'info' },
  PARTIALLY_PAID: { label: 'Qismən ödənilib', tone: 'warning' },
  PAID: { label: 'Ödənilib', tone: 'success' },
  OVERDUE: { label: 'Gecikib', tone: 'danger' },
  DISPUTED: { label: 'Mübahisədə', tone: 'danger' },
  REVERSED: { label: 'Ləğv edilib', tone: 'neutral' },
};

export const settlementStatusLabels: Record<string, { label: string; tone: Tone }> = {
  DRAFT: { label: 'Qaralama', tone: 'neutral' },
  ISSUED: { label: 'Təqdim edilib', tone: 'info' },
  PARTIALLY_PAID: { label: 'Qismən ödənilib', tone: 'warning' },
  PAID: { label: 'Ödənilib', tone: 'success' },
  OVERDUE: { label: 'Gecikib', tone: 'danger' },
  DISPUTED: { label: 'Mübahisədə', tone: 'danger' },
  CANCELLED: { label: 'Ləğv edilib', tone: 'neutral' },
};

export const pageKindLabels: Record<string, string> = { LEGAL: 'Hüquqi mətn', INFO: 'Məlumat səhifəsi', FAQ: 'FAQ səhifəsi' };
export const localeLabels: Record<string, string> = { az: 'Azərbaycanca', en: 'English', ru: 'Русский' };
export const faqAudienceLabels: Record<string, string> = { GENERAL: 'Hamı üçün', CUSTOMER: 'Müştərilər', COMPANY: 'Şirkətlər' };

export const promotionKindLabels: Record<string, string> = {
  FEATURED_TOUR: 'Önə çıxarılan tur',
  SPONSORED_SEARCH: 'Axtarışda sponsorlu',
  HOME_BANNER: 'Ana səhifə bannteri',
  COMPANY_PLACEMENT: 'Şirkət yerləşdirilməsi',
};
export const promotionStatusLabels: Record<string, { label: string; tone: Tone }> = {
  DRAFT: { label: 'Qaralama', tone: 'neutral' },
  ACTIVE: { label: 'Aktiv', tone: 'success' },
  PAUSED: { label: 'Dayandırılıb', tone: 'warning' },
  ENDED: { label: 'Bitib', tone: 'neutral' },
};

export const configLabels: Record<string, string> = {
  'commission.default_percent': 'Ümumi komissiya faizi, %',
  'booking.default_hold_hours': 'Rezervasiyanın saxlanma müddəti, saat',
  'commission.settlement_due_days': 'Hesablaşma ödənişi müddəti, gün',
  'travel_request.max_companies': 'Bir sorğuya təyin olunan maksimum şirkət',
  'travel_request.expiry_days': 'Səyahət sorğusunun etibarlılığı, gün',
  'quotation.default_validity_days': 'Təklifin etibarlılığı, gün',
  'booking.infants_take_seat': 'Körpələr yer tutur',
};

export const adminModules: [string, string][] = [
  ['dashboard', 'İdarə paneli'], ['companies', 'Şirkətlər'], ['listings', 'Moderasiya'], ['customers', 'Müştərilər'], ['bookings', 'Rezervasiyalar'], ['requests', 'Səyahət sorğuları'],
  ['commission', 'Maliyyə'], ['support', 'Dəstək'], ['premium', 'Təbliğ'], ['content', 'Məzmun'], ['config', 'Parametrlər'], ['admins', 'Adminlər və rollar'], ['audit', 'Audit jurnalı'], ['export', 'İxrac'],
];
export const adminModuleLabel = (m: string) => adminModules.find(([k]) => k === m)?.[1] ?? m;

export const memberStatusLabels: Record<string, { label: string; tone: Tone }> = {
  ACTIVE: { label: 'Aktiv', tone: 'success' },
  INVITED: { label: 'Dəvət edilib', tone: 'info' },
  DISABLED: { label: 'Deaktiv', tone: 'neutral' },
};
