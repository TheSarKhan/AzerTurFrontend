// Mirrors the backend records. Dates are ISO strings, money is a number plus a currency code.

export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

export interface Money {
  currency: string;
  amount: number;
}

export interface UserInfo {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  type: 'CUSTOMER' | 'BUSINESS' | 'ADMIN';
  locale: string;
  emailVerified: boolean;
  mfaEnabled: boolean;
}

export type CompanyStatus = 'DRAFT' | 'PENDING_REVIEW' | 'UNDER_REVIEW' | 'REVISION_REQUIRED' | 'APPROVED' | 'REJECTED' | 'SUSPENDED' | 'DEACTIVATED';

export interface CompanyInfo {
  id: string;
  memberId: string;
  name: string;
  slug: string;
  status: CompanyStatus;
  role: string;
}

export interface Me {
  user: UserInfo;
  company: CompanyInfo | null;
  companies: CompanyInfo[];
  permissions: string[];
  mfaEnrollmentRequired: boolean;
}

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  me: Me;
}

export interface LoginRequest {
  email: string;
  password: string;
  mfaCode?: string;
  companyId?: string;
}

export interface PartnerRegistration {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  legalName: string;
  brandName: string;
  voen: string;
  activityType?: string;
  categoryIds?: string[];
}

export interface ServiceCategory {
  id: string;
  code: string;
  slug: string;
  nameAz: string;
  nameEn: string;
  nameRu: string;
  mode: 'CATALOG' | 'REQUEST';
  active: boolean;
}

// ---- dashboard ----
export interface SeriesPoint {
  date: string;
  bookings: number;
  sales: Money[];
}
export interface SourceKpi {
  key: string;
  count: number;
  amounts: Money[];
}
export interface Activity {
  type: string;
  title: string;
  subtitle: string | null;
  link: string | null;
  at: string;
}
export interface UpcomingDeparture {
  tourId: string;
  title: string;
  date: string;
  capacity: number;
  booked: number;
}
export interface Dashboard {
  from: string;
  to: string;
  bookings: number;
  newBookings: number;
  confirmedBookings: number;
  activeTours: number;
  newLeads: number;
  openTasks: number;
  overdueTasks: number;
  sales: Money[];
  revenue: Money[];
  expenses: Money[];
  receivables: Money[];
  series: SeriesPoint[];
  bySource: SourceKpi[];
  recent: Activity[];
  upcoming: UpcomingDeparture[];
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface ReportRow {
  key: string;
  label: string;
  count: number;
  currency: string;
  amount: number;
}

export interface PipelineColumn {
  status: string;
  count: number;
  totals: Money[];
  hasMore: boolean;
}
export interface Pipeline {
  columns: PipelineColumn[];
}

// ---- catalog ----
export type TourStatus = 'DRAFT' | 'PENDING_REVIEW' | 'REVISION_REQUIRED' | 'PUBLISHED' | 'REJECTED' | 'PAUSED' | 'SOLD_OUT' | 'EXPIRED' | 'ARCHIVED';

export interface TourRow {
  id: string;
  title: string;
  slug: string;
  status: TourStatus;
  category: string;
  destination: string | null;
  minPrice: number | null;
  currency: string;
  seatsAvailable: number;
  nextDeparture: string | null;
  coverFileId: string | null;
  updatedAt: string;
  bookings: number;
}

export interface TourStats {
  byStatus: Partial<Record<TourStatus, number>>;
  total: number;
  openSeats: number;
  bookings: number;
}

export interface TourBase {
  title: string;
  categoryId: string;
  summary: string | null;
  description: string | null;
  countryId: string | null;
  cityId: string | null;
  originCityId: string | null;
  departurePoint: string | null;
  durationDays: number | null;
  durationNights: number | null;
  currency: string;
  priceMode: 'PER_PERSON' | 'PER_PACKAGE' | null;
  discountPercent: number | null;
  hotelName: string | null;
  hotelStars: number | null;
  mealPlan: string | null;
  flightInfo: string | null;
  baggageInfo: string | null;
  transferIncluded: boolean;
  transferInfo: string | null;
  paymentTerms: string | null;
  cancellationTerms: string | null;
}

export interface PriceRow {
  roomOptionId: string | null;
  passengerType: 'ADULT' | 'CHILD' | 'INFANT' | 'PACKAGE';
  amount: number;
}
export interface DepartureView {
  id: string;
  departureDate: string;
  returnDate: string | null;
  capacity: number;
  held: number;
  confirmed: number;
  available: number;
  status: 'OPEN' | 'CLOSED';
  note: string | null;
  prices: PriceRow[];
}
export interface DepartureInput {
  departureDate: string;
  returnDate: string | null;
  capacity: number;
  status: 'OPEN' | 'CLOSED';
  note: string | null;
  prices: PriceRow[];
}
export interface RoomView {
  id: string;
  name: string;
  capacity: number;
  description: string | null;
}
export interface ItineraryView {
  dayNumber: number;
  title: string;
  description: string | null;
  meals: string | null;
}
export interface MediaView {
  id: string;
  fileId: string;
  alt: string | null;
  position: number;
}
export interface TourEditor {
  id: string;
  status: TourStatus;
  statusReason: string | null;
  slug: string;
  base: TourBase;
  coverFileId: string | null;
  rooms: RoomView[];
  itinerary: ItineraryView[];
  included: string[];
  excluded: string[];
  media: MediaView[];
  departures: DepartureView[];
  minPrice: number | null;
  seatsAvailable: number;
  updatedAt: string;
  publishedAt: string | null;
}

export interface Country {
  id: string;
  code: string;
  slug: string;
  nameAz: string;
}
export interface City {
  id: string;
  countryId: string;
  slug: string;
  nameAz: string;
}
export interface Currency {
  code: string;
  name: string;
  symbol: string;
}
export interface UploadedFile {
  id: string;
  name: string;
  contentType: string;
  size: number;
  visibility: 'PUBLIC' | 'PRIVATE';
  purpose: string;
}

// ---- company ----
export interface CompanyView {
  id: string;
  legalName: string;
  brandName: string;
  slug: string;
  voen: string | null;
  activityType: string;
  description: string | null;
  address: string | null;
  cityId: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  instagram: string | null;
  facebook: string | null;
  whatsapp: string | null;
  representativeName: string | null;
  representativePhone: string | null;
  representativePosition: string | null;
  logoFileId: string | null;
  coverFileId: string | null;
  status: CompanyStatus;
  statusReason: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  holdHours: number;
  categoryIds: string[];
  emailVerified: boolean;
}
export type CompanyForm = Omit<CompanyView, 'id' | 'slug' | 'status' | 'statusReason' | 'submittedAt' | 'approvedAt' | 'holdHours' | 'categoryIds' | 'emailVerified'>;

export interface CompanyDocument {
  id: string;
  kind: string;
  fileId: string;
  fileName: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  reviewNote: string | null;
  createdAt: string;
}
export interface BankAccount {
  id: string;
  bankName: string;
  accountHolder: string;
  iban: string;
  swift: string | null;
  currency: string;
  primary: boolean;
}
export interface CompanyHistoryItem {
  fromStatus: string | null;
  toStatus: string;
  reason: string | null;
  actorUserId: string | null;
  actorName: string | null;
  createdAt: string;
}
