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
  refunds: Money[];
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
  childPercent: number | null;
  infantPercent: number | null;
  hotelName: string | null;
  hotelStars: number | null;
  mealPlan: string | null;
  flightInfo: string | null;
  baggageInfo: string | null;
  transferIncluded: boolean;
  transferInfo: string | null;
  paymentTerms: string | null;
  cancellationTerms: string | null;
  hotelId: string | null;
}

/** An entry of the shared hotel directory. */
export interface Hotel {
  id: string;
  name: string;
  cityId: string;
  city: string;
  stars: number | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  photoFileIds: string[];
  editable: boolean;
}
export interface HotelPlace {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
}

export interface PriceRow {
  roomOptionId: string | null;
  passengerType: 'ADULT' | 'CHILD' | 'INFANT' | 'PACKAGE';
  amount: number;
}
export interface DepartureView {
  id: string;
  /** null is the tour's standing price list: no fixed date, customers ask for a day themselves. */
  departureDate: string | null;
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
  /** null is the tour's standing price list: no fixed date, customers ask for a day themselves. */
  departureDate: string | null;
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
  stars: number | null;
  hotelId: string | null;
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
  latitude: number | null;
  longitude: number | null;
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

// ---- bookings ----
export type BookingStatus = 'NEW' | 'PENDING_CONFIRMATION' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'REJECTED' | 'EXPIRED';
export type PaymentStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'REFUND_PENDING' | 'PARTIALLY_REFUNDED' | 'REFUNDED';

export interface BookingRow {
  id: string;
  cancellationRequested: boolean;
  code: string;
  serviceTitle: string;
  customerId: string | null;
  customerName: string;
  customerPhone: string | null;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  source: string;
  currency: string;
  total: number;
  paid: number;
  serviceDate: string | null;
  createdAt: string;
  assignedName: string | null;
  holdExpiresAt: string | null;
}

export interface BookingItem {
  kind: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}
export interface BookingTraveler {
  id: string;
  fullName: string;
  passengerType: string | null;
  birthDate: string | null;
  gender: string | null;
  citizenship: string | null;
  passportMasked: string | null;
  passportExpiry: string | null;
  lead: boolean;
}
export interface BookingEvent {
  id: string;
  kind: string;
  fromStatus: string | null;
  toStatus: string | null;
  body: string | null;
  actorLabel: string | null;
  createdAt: string;
}
export interface BookingPayment {
  id: string;
  amount: number;
  currency: string;
  method: string;
  paidAt: string;
  reference: string | null;
  note: string | null;
  recordedBy: string | null;
  voided: boolean;
  voidReason: string | null;
}
export interface BookingRefund {
  id: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  method: string | null;
  reason: string;
  refundedAt: string | null;
  createdAt: string;
}
export interface BookingDocument {
  id: string;
  fileId: string;
  fileName: string;
  kind: string;
  note: string | null;
  createdAt: string;
}
export interface BookingDetail {
  id: string;
  cancellationRequested: boolean;
  code: string;
  source: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  customerId: string | null;
  customerName: string;
  contactName: string;
  contactPhone: string | null;
  contactEmail: string | null;
  tourId: string | null;
  departureId: string | null;
  roomOptionId: string | null;
  serviceTitle: string;
  serviceDate: string | null;
  serviceEndDate: string | null;
  currency: string;
  adults: number;
  children: number;
  infants: number;
  seats: number;
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  refunded: number;
  outstanding: number;
  customerNote: string | null;
  internalNote: string | null;
  holdExpiresAt: string | null;
  assignedMemberId: string | null;
  assignedName: string | null;
  cancelReason: string | null;
  leadId: string | null;
  quotationId: string | null;
  travelRequestId: string | null;
  confirmedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  version: number;
  items: BookingItem[];
  travelers: BookingTraveler[];
  events: BookingEvent[];
  payments: BookingPayment[];
  refunds: BookingRefund[];
  documents: BookingDocument[];
  commission: { percent: number; amount: number; status: string } | null;
  actions: string[];
}

export interface QuoteLine {
  kind: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}
export interface Quote {
  currency: string;
  lines: QuoteLine[];
  subtotal: number;
  discountPercent: number;
  discount: number;
  total: number;
  seats: number;
  available: number;
}

// ---- customers ----
export interface CustomerRow {
  id: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  source: string;
  assignedMemberId: string | null;
  assignedName: string | null;
  bookings: number;
  createdAt: string;
}
export interface Money {
  currency: string;
  amount: number;
}
export interface CustomerOverview {
  id: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  birthDate: string | null;
  source: string;
  assignedMemberId: string | null;
  assignedName: string | null;
  notes: string | null;
  hasAccount: boolean;
  createdAt: string;
  billed: Money[];
  paid: Money[];
  outstanding: Money[];
  bookingCount: number;
  leadCount: number;
}
export interface CustomerBooking {
  id: string;
  code: string;
  serviceTitle: string;
  status: string;
  paymentStatus: string;
  currency: string;
  total: number;
  paid: number;
  serviceDate: string | null;
  createdAt: string;
}
export interface CustomerLead {
  id: string;
  title: string;
  status: string;
  amount: number | null;
  currency: string | null;
  createdAt: string;
}
export interface CustomerForm {
  fullName: string;
  phone: string | null;
  email: string | null;
  birthDate: string | null;
  source: string;
  assignedMemberId: string | null;
  notes: string | null;
}

// ---- finance ----
export interface CurrencySummary {
  currency: string;
  revenue: number;
  refunds: number;
  expenses: number;
  profit: number;
  receivables: number;
  commissionDue: number;
  commissionPending: number;
}
export interface FinanceSummary {
  from: string;
  to: string;
  byCurrency: CurrencySummary[];
}
export interface ExpenseView {
  id: string;
  category: string;
  amount: number;
  currency: string;
  incurredOn: string;
  vendor: string | null;
  description: string | null;
  bookingId: string | null;
  bookingCode: string | null;
  createdAt: string;
}
export interface ExpenseForm {
  category: string;
  amount: number;
  currency: string;
  incurredOn: string;
  vendor: string | null;
  description: string | null;
}
export interface PaymentRow {
  id: string;
  bookingId: string;
  bookingCode: string;
  customerName: string;
  amount: number;
  currency: string;
  method: string;
  paidAt: string;
  reference: string | null;
  voided: boolean;
}
export interface CommissionRow {
  id: string;
  bookingId: string;
  bookingCode: string;
  serviceTitle: string;
  currency: string;
  baseAmount: number;
  percent: number;
  amount: number;
  paidAmount: number;
  status: string;
  accruedAt: string | null;
  settlementId: string | null;
  disputeNote: string | null;
}
export interface SettlementRow {
  id: string;
  code: string;
  currency: string;
  periodStart: string;
  periodEnd: string;
  total: number;
  paid: number;
  status: string;
  dueDate: string | null;
  issuedAt: string | null;
}

// ---- team ----
export interface Member {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  roleId: string;
  roleName: string;
  roleCode: string;
  status: 'ACTIVE' | 'INVITED' | 'DISABLED';
  joinedAt: string | null;
  lastLoginAt: string | null;
}
export interface RoleView {
  id: string;
  code: string;
  name: string;
  description: string | null;
  system: boolean;
  members: number;
  permissions: string[];
}
export interface PermissionView {
  code: string;
  module: string;
  description: string;
}

export interface BulkDepartureInput {
  dates: string[];
  returnAfterDays: number | null;
  capacity: number;
  note: string | null;
  prices: PriceRow[];
}
export interface BulkDepartureResult {
  created: number;
  skipped: string[];
  tour: TourEditor;
}

// ---- quotations (təkliflər) ----
export type QuotationStatus = 'DRAFT' | 'SENT' | 'VIEWED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'CONVERTED';

export interface QuotationRow {
  id: string;
  code: string;
  title: string;
  status: QuotationStatus;
  customerId: string;
  customerName: string;
  currency: string;
  minTotal: number | null;
  maxTotal: number | null;
  validUntil: string | null;
  createdAt: string;
  sentAt: string | null;
}

export interface QuotationItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface QuotationOption {
  id: string;
  title: string;
  description: string | null;
  duration: string | null;
  tourId: string | null;
  startDate: string | null;
  endDate: string | null;
  travelers: number | null;
  recommended: boolean;
  total: number;
  inclusions: string[];
  items: QuotationItem[];
}

export interface QuotationBank {
  bankName: string | null;
  accountHolder: string | null;
  iban: string | null;
  currency: string | null;
}

export interface QuotationBrand {
  name: string;
  legalName: string | null;
  voen: string | null;
  logoFileId: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  website: string | null;
  bankAccounts: QuotationBank[];
}

export interface QuotationView {
  id: string;
  code: string;
  title: string;
  status: QuotationStatus;
  customerId: string;
  customerName: string;
  customerPhone: string | null;
  customerEmail: string | null;
  leadId: string | null;
  currency: string;
  notes: string | null;
  terms: string | null;
  validUntil: string | null;
  sentAt: string | null;
  viewedAt: string | null;
  decidedAt: string | null;
  decisionNote: string | null;
  selectedOptionId: string | null;
  bookingId: string | null;
  createdAt: string;
  options: QuotationOption[];
  brand: QuotationBrand;
}

export interface QuotationSendResult {
  quotation: QuotationView;
  /** The public offer link. Shown once at send time; a new one can be issued, which retires the old. */
  shareUrl: string;
}

export interface QuotationItemInput {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface QuotationOptionInput {
  title: string;
  description: string | null;
  duration: string | null;
  tourId: string | null;
  startDate: string | null;
  endDate: string | null;
  travelers: number | null;
  recommended: boolean;
  inclusions: string[];
  items: QuotationItemInput[];
}

export interface QuotationInput {
  title: string;
  customerId: string | null;
  leadId: string | null;
  currency: string;
  notes: string | null;
  terms: string | null;
  validUntil: string | null;
  options: QuotationOptionInput[];
}
