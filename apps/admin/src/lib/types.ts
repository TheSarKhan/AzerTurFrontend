import type { BankAccount, CompanyDocument, CompanyHistoryItem, CompanyView, Money } from '@aztrip/api';

export interface AdminDashboard {
  from: string;
  to: string;
  gmv: Money[];
  commissionAccrued: Money[];
  commissionCollected: Money[];
  commissionOutstanding: Money[];
  companiesApproved: number;
  companiesPending: number;
  toursPublished: number;
  toursPending: number;
  bookings: number;
  bookingsMarketplace: number;
  customers: number;
  openRequests: number;
  openTickets: number;
  series: { date: string; bookings: number; signups: number; gmv: Money[] }[];
  companiesByStatus: { status: string; count: number }[];
  customerStats: { added: number; verified: number; google: number; booked: number };
}

export interface AdminCompanyRow {
  id: string;
  brandName: string;
  legalName: string;
  voen: string | null;
  status: string;
  submittedAt: string | null;
  createdAt: string;
  ownerEmail: string | null;
  tours: number;
}

export interface AdminCompanyDetail {
  company: CompanyView;
  documents: CompanyDocument[];
  bankAccounts: BankAccount[];
  history: CompanyHistoryItem[];
}

export interface ModerationRow {
  id: string;
  tourId: string;
  tourTitle: string;
  companyId: string;
  companyName: string;
  status: string;
  resubmission: boolean;
  submittedAt: string;
  reviewedAt: string | null;
  reason: string | null;
}

export interface TourPreview {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  description: string | null;
  category: string;
  country: string | null;
  city: string | null;
  origin: string | null;
  departurePoint: string | null;
  durationDays: number | null;
  durationNights: number | null;
  currency: string;
  priceMode: string;
  discountPercent: number;
  hotelName: string | null;
  hotelStars: number | null;
  mealPlan: string | null;
  flightInfo: string | null;
  transferIncluded: boolean;
  transferInfo: string | null;
  paymentTerms: string | null;
  cancellationTerms: string | null;
  status: string;
  price: number | null;
  oldPrice: number | null;
  coverFileId: string | null;
  media: { id: string; fileId: string; alt: string | null }[];
  itinerary: { dayNumber: number; title: string; description: string | null }[];
  included: string[];
  excluded: string[];
  departures: { id: string; departureDate: string | null; returnDate: string | null; available: number }[];
  company: { id: string; name: string; slug: string } | null;
}

export interface AdminCustomerRow {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  status: string;
  emailVerifiedAt: string | null;
  bookings: number;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AdminBookingRow {
  id: string;
  code: string;
  companyName: string;
  companyId: string;
  serviceTitle: string;
  customerName: string;
  status: string;
  paymentStatus: string;
  source: string;
  currency: string;
  total: number;
  commissionAmount: number | null;
  createdAt: string;
}

export interface AdminRequestRow {
  id: string;
  code: string;
  category: string;
  destination: string | null;
  contactName: string;
  status: string;
  offers: number;
  companies: number;
  createdAt: string;
}

export interface RequestOffer {
  id: string;
  companyName: string;
  title: string;
  description: string | null;
  price: number;
  currency: string;
  hotelName: string | null;
  nights: number | null;
  inclusions: string | null;
  validUntil: string | null;
  status: string;
  createdAt: string;
}

export interface AdminRequestDetail {
  request: {
    id: string; code: string; category: string; destination: string | null; origin: string | null; dateFrom: string | null; dateTo: string | null; flexibleDays: number; adults: number; children: number; infants: number;
    budgetMin: number | null; budgetMax: number | null; currency: string; hotelStarsMin: number | null; mealPlan: string | null; extras: string | null; notes: string | null; status: string; expiresAt: string; createdAt: string;
  };
  contactName: string;
  contactPhone: string | null;
  contactEmail: string | null;
  offers: RequestOffer[];
  selectedOfferId: string | null;
  bookingId: string | null;
}

export interface TicketRow {
  id: string;
  code: string;
  subject: string;
  category: string;
  status: string;
  requesterType: string;
  name: string;
  companyId: string | null;
  companyName: string | null;
  assignedName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TicketDetail {
  ticket: TicketRow;
  email: string | null;
  phone: string | null;
  bookingId: string | null;
  bookingCode: string | null;
  messages: { id: string; authorType: string; authorName: string; body: string; internal: boolean; createdAt: string }[];
}

export interface CommissionRule {
  id: string;
  companyId: string | null;
  companyName: string | null;
  categoryId: string | null;
  categoryName: string | null;
  percent: number;
  active: boolean;
  validFrom: string | null;
  validTo: string | null;
  note: string | null;
  createdAt: string;
}

export interface CommissionRecord {
  id: string;
  companyId: string;
  companyName: string;
  bookingCode: string;
  currency: string;
  baseAmount: number;
  percent: number;
  amount: number;
  paidAmount: number;
  status: string;
  settlementId: string | null;
  disputeNote: string | null;
  createdAt: string;
}

export interface SettlementRow {
  id: string;
  code: string;
  companyId: string;
  companyName: string;
  currency: string;
  periodStart: string;
  periodEnd: string;
  total: number;
  paid: number;
  status: string;
  dueDate: string | null;
  issuedAt: string | null;
  items: number;
}

export interface SettlementDetail {
  settlement: SettlementRow;
  items: { commissionId: string; bookingId: string; bookingCode: string; serviceTitle: string; baseAmount: number; percent: number; amount: number; paidAmount: number; status: string }[];
  payments: { id: string; amount: number; paidAt: string; reference: string | null; note: string | null }[];
}

export interface ContentPage {
  id: string;
  kind: 'LEGAL' | 'INFO' | 'FAQ';
  slug: string;
  locale: string;
  title: string;
  body: string;
  position: number;
  published: boolean;
  updatedAt: string;
}

export interface FaqItem {
  id: string;
  locale: string;
  audience: 'GENERAL' | 'CUSTOMER' | 'COMPANY';
  question: string;
  answer: string;
  position: number;
  published: boolean;
}

export interface Promotion {
  id: string;
  kind: string;
  companyId: string | null;
  companyName: string | null;
  tourId: string | null;
  tourTitle: string | null;
  title: string | null;
  subtitle: string | null;
  imageFileId: string | null;
  linkUrl: string | null;
  startsAt: string;
  endsAt: string;
  priority: number;
  status: string;
  price: number | null;
  currency: string | null;
  note: string | null;
  live: boolean;
}

export interface AuditRow {
  id: string;
  actorUserId: string | null;
  actorName: string | null;
  actorType: string | null;
  companyId: string | null;
  companyName: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  ip: string | null;
  detail: string | null;
  createdAt: string;
}

export interface ConfigItem { key: string; value: string; description: string | null }
export interface CurrencyItem { code: string; name: string; symbol: string; rateToAzn: number; active: boolean }
export interface CategoryItem { id: string; code: string; slug: string; nameAz: string; nameEn: string; nameRu: string; mode: string; active: boolean }
export interface CountryItem { id: string; code: string; slug: string; nameAz: string; nameEn: string; nameRu: string; active: boolean }
export interface CityItem { id: string; countryId: string; slug: string; nameAz: string; nameEn: string; nameRu: string; latitude: number | null; longitude: number | null; popular: boolean; active: boolean }
export interface LanguageItem { code: string; name: string; active: boolean; isDefault: boolean }

export interface AccountRow {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  type: 'CUSTOMER' | 'BUSINESS' | 'ADMIN';
  status: 'ACTIVE' | 'DISABLED' | 'PENDING_VERIFICATION';
  emailVerified: boolean;
  hasPassword: boolean;
  locked: boolean;
  companyName: string | null;
  companyId: string | null;
  roleName: string | null;
  createdAt: string;
  lastLoginAt: string | null;
}
