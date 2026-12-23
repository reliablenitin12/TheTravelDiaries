export type ApiResponse<T> = {
  success: boolean;
  data: T;
  error: { code: string; message: string } | null;
  meta: Record<string, unknown> | null;
};

export type PublicSettings = {
  brandName: string;
  ownerName: string;
  phone: string;
  whatsapp: string;
  email: string;
  defaultAdvancePaise: number;
  tagline: string;
  logoUrl?: string;
  heroImageUrl?: string;
  heroEyebrow?: string;
  searchPlaceholder?: string;
  groupAgeValue?: string;
  groupAgeLabel?: string;
  featuredTitle?: string;
  bestsellersTitle?: string;
  upcomingTitle?: string;
  backpackingTitle?: string;
  treksTitle?: string;
  internationalTitle?: string;
  destinationsTitle?: string;
  customTitle?: string;
  customBody?: string;
  customCta?: string;
  corporateCta?: string;
  valueProp1?: string;
  valueProp2?: string;
  valueProp3?: string;
  valueProp4?: string;
  storiesTitle?: string;
  blogsTitle?: string;
  faqTitle?: string;
  tripsPageTitle?: string;
  tripsPageIntro?: string;
};

export type Destination = {
  id: string;
  name: string;
  slug: string;
  scope: "DOMESTIC" | "INTERNATIONAL";
  region: string | null;
  summary: string;
  description?: string;
  bestTimeToVisit?: string | null;
  heroImageUrl?: string | null;
  trips?: TripCard[];
};

export type TripCard = {
  id: string;
  title: string;
  slug: string;
  summary: string;
  durationNights: number;
  durationDays: number;
  pickupLocation: string | null;
  dropLocation: string | null;
  startingPricePaise: number;
  compareAtPricePaise: number | null;
  badge: string | null;
  heroImageUrl: string | null;
  isFeatured: boolean;
  destination: { name: string; slug: string; scope: string; region: string | null };
  categories?: { name: string; slug: string }[];
  nextDeparture?: { startDate: string; seatsAvailable: number; status: string } | null;
  rating?: number | null;
  reviewCount?: number;
};

export type Departure = {
  id: string;
  startDate: string;
  endDate: string;
  pickupLocation: string;
  capacity: number;
  seatsAvailable: number;
  status: string;
};

export type TripDetail = TripCard & {
  description: string;
  difficulty: string | null;
  minAge: number | null;
  maxAge: number | null;
  maxGroupSize: number | null;
  advancePerPersonPaise: number;
  highlights: string[];
  thingsToCarry: string | null;
  cancellationPolicy: string | null;
  images: { id: string; url: string; alt: string | null }[];
  itinerary: { id: string; dayNumber: number; title: string; description: string; meals: string | null; accommodation: string | null; imageUrl?: string | null }[];
  inclusions: { id: string; label: string }[];
  exclusions: { id: string; label: string }[];
  faqs: { id: string; question: string; answer: string }[];
  pricing: { id: string; adultPricePaise: number; roomType: { name: string; occupancy: number } }[];
  departures: Departure[];
  reviews: { id: string; rating: number; body: string; user: { fullName: string } }[];
  related: TripCard[];
};

export type HomePayload = {
  featured: TripCard[];
  bestsellers: TripCard[];
  backpacking: TripCard[];
  treks: TripCard[];
  international: TripCard[];
  upcoming: Array<{
    id: string;
    startDate: string;
    endDate: string;
    seatsAvailable: number;
    status: string;
    trip: TripCard & { destination: { name: string; slug: string; scope: string } };
  }>;
  categories: { id: string; name: string; slug: string }[];
  testimonials: { id: string; authorName: string; quote: string; tripName: string | null }[];
  faqs: { id: string; question: string; answer: string }[];
  blogs: { id: string; title: string; slug: string; excerpt: string; body?: string; coverImageUrl?: string | null }[];
  destinations: Destination[];
  cms?: PublicSettings;
  stats: { reviews: number; trips: number; destinations: number; travellersLabel: string };
};

export type Booking = {
  id: string;
  bookingNumber: string;
  status: string;
  occupancy: string;
  travellerCount: number;
  payableNowPaise: number;
  totalPaise: number;
  amountPaidPaise: number;
  trip: { title: string; slug: string };
  batch: { startDate: string; endDate: string };
};

export type Quote = {
  travellerCount: number;
  occupancy: string;
  unitPricePaise: number;
  subtotalPaise: number;
  advancePaise: number;
  remainingPaise: number;
  seatsAvailable: number;
};
