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
