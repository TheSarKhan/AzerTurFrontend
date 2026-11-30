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
