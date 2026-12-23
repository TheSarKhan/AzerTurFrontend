export interface Page<T> { items: T[]; page: number; size: number; totalElements: number; totalPages: number; hasNext: boolean }

export interface TourCardData {
  id: string; slug: string; title: string; category: string; country: string; city: string | null;
  durationDays: number; durationNights: number; hotelName: string | null; hotelStars: number | null; mealPlan: string | null;
  companyName: string; companySlug: string; companyLogoFileId: string | null;
  price: number; oldPrice: number | null; currency: string; priceUnit: string; discountPercent: number;
  nextDeparture: string | null; seatsAvailable: number; coverFileId: string | null; sponsored: boolean; transferIncluded: boolean;
}

export interface DeparturePrice { roomOptionId: string | null; passengerType: string; amount: number }
export interface Departure { id: string; departureDate: string | null; returnDate: string | null; available: number; prices: DeparturePrice[] }
export interface Room { id: string; name: string; capacity: number; description: string | null; stars: number | null; hotelId: string | null }
export interface Hotel { id: string; name: string; city: string; stars: number | null; address: string | null; latitude: number | null; longitude: number | null; photoFileIds: string[] }
export interface Media { id: string; fileId: string; alt: string | null; position: number }

export interface TourDetailData {
  id: string; slug: string; title: string; summary: string | null; description: string | null;
  category: string; categoryCode: string; country: string; city: string | null; origin: string | null; departurePoint: string | null;
  durationDays: number; durationNights: number; currency: string; priceMode: string; discountPercent: number;
  hotelName: string | null; hotelStars: number | null; mealPlan: string | null; flightInfo: string | null; baggageInfo: string | null;
  transferIncluded: boolean; transferInfo: string | null; paymentTerms: string | null; cancellationTerms: string | null;
  price: number; oldPrice: number | null; seatsAvailable: number; coverFileId: string | null;
  hotels: Hotel[]; media: Media[]; rooms: Room[]; itinerary: { dayNumber: number; title: string; description: string | null; meals: string | null }[];
  included: string[]; excluded: string[]; departures: Departure[];
  company: { id: string; name: string; slug: string; logoFileId: string | null; verified: boolean }; sponsored: boolean;
}

export interface Quote {
  currency: string; lines: { kind: string; description: string; quantity: number; unitPrice: number; total: number }[];
  subtotal: number; discountPercent: number; discount: number; total: number; seats: number; available: number;
}

export interface Destination { id: string; slug: string; name: string; country: string; countryId: string; tours: number; fromPriceAzn: number | null }
export interface CompanyCard { id: string; brandName: string; slug: string; description: string | null; logoFileId: string | null; coverFileId: string | null; city: string | null; activeTours: number }
export interface CompanyProfile extends CompanyCard {
  activityType: string | null; address: string | null; phone: string | null; email: string | null; website: string | null;
  instagram: string | null; facebook: string | null; whatsapp: string | null; verifiedSince: string | null; categories: string[];
}
export interface Category { id: string; code: string; slug: string; nameAz: string; mode: 'CATALOG' | 'REQUEST' | string; active: boolean }
export interface HomeData { featured: TourCardData[]; domestic: TourCardData[]; international: TourCardData[]; destinations: Destination[]; banners: unknown[] }

export interface BookingConfirmation {
  code: string; status: string; serviceTitle: string; serviceDate: string | null; currency: string; total: number; holdExpiresAt: string | null;
  company: { name: string; phone: string | null; email: string | null }; message: string | null;
}
export interface TrackingView {
  code: string; status: string; paymentStatus: string; serviceTitle: string; serviceDate: string | null; serviceEndDate: string | null; currency: string;
  total: number; paid: number; outstanding: number; adults: number; children: number; infants: number; holdExpiresAt: string | null; createdAt: string;
  company: { name: string; phone: string | null; email: string | null }; cancellationRequested: boolean; message: string | null; reason: string | null;
  timeline: { id: string; kind: string; fromStatus: string | null; toStatus: string | null; body: string | null; actorLabel: string | null; createdAt: string }[];
  payments: { id: string; amount: number; currency: string; method: string; paidAt: string; voided: boolean }[];
}

export interface TravelRequestCreated { code: string; status: string; accessToken: string; trackUrl: string; companiesNotified: number }
export interface TravelOffer {
  id: string; companyName: string; companySlug: string | null; title: string; description: string | null; price: number; currency: string;
  hotelName: string | null; nights: number | null; inclusions: string | null; validUntil: string | null; status: string; createdAt: string;
}
export interface RequesterView {
  request: { id: string; code: string; category: string; destination: string | null; origin: string | null; dateFrom: string | null; dateTo: string | null; adults: number; children: number; infants: number; budgetMax: number | null; currency: string | null; status: string; expiresAt: string | null; createdAt: string };
  contactName: string; offers: TravelOffer[]; selectedOfferId: string | null; bookingId: string | null;
}

export interface Me { user: { id: string; email: string; fullName: string; phone: string | null; emailVerified?: boolean; avatarFileId?: string | null;
  birthDate?: string | null; gender?: 'MALE' | 'FEMALE' | null; country?: string | null; city?: string | null; hasPassword?: boolean; googleLinked?: boolean } }
export interface AuthResponse { accessToken: string; refreshToken: string; me: Me }
export interface MyBooking { id: string; code: string; serviceTitle: string; status: string; paymentStatus: string; currency: string; total: number; serviceDate: string | null; companyName: string; tourId: string; createdAt: string }
export interface MyRequest { id: string; code: string; category: string; destination: string | null; status: string; offers: number; createdAt: string }
