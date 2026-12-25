import type { Booking, CatalogFilters, Destination, HomePayload, PublicSettings, Quote, TripCard, TripDetail } from "../types/api";

export const tripCard: TripCard = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Kashmir Winter Journey",
  slug: "kashmir-winter-journey",
  summary: "Snow and valleys",
  durationNights: 5,
  durationDays: 6,
  pickupLocation: "Srinagar",
  dropLocation: "Srinagar",
  startingPricePaise: 2500000,
  compareAtPricePaise: 2650000,
  badge: "Bestseller",
  heroImageUrl: "https://example.com/kashmir.jpg",
  isFeatured: true,
  destination: { name: "Kashmir", slug: "kashmir", scope: "DOMESTIC", region: "North" },
  rating: 4.8,
  reviewCount: 2,
};

export const destination: Destination = {
  id: "dest-1",
  name: "Kashmir",
  slug: "kashmir",
  scope: "DOMESTIC",
  region: "North",
  summary: "Valleys and snow",
  description: "A winter valley",
  bestTimeToVisit: "December to March",
  heroImageUrl: "https://example.com/dest.jpg",
  images: [
    { id: "dest-img-1", url: "https://example.com/dest.jpg", alt: "Kashmir" },
    { id: "dest-img-2", url: "https://example.com/dest-2.jpg", alt: null },
  ],
  trips: [tripCard],
};

export const tripDetail: TripDetail = {
  ...tripCard,
  description: "A winter Kashmir departure.",
  difficulty: "Easy",
  minAge: 18,
  maxAge: 40,
  maxGroupSize: 18,
  advancePerPersonPaise: 100,
  highlights: ["Dal Lake evening"],
  thingsToCarry: "Warm layers",
  cancellationPolicy: "Credit note after advance rules.",
  images: [
    { id: "img-1", url: "https://example.com/1.jpg", alt: "Lake" },
    { id: "img-2", url: "https://example.com/2.jpg", alt: null },
  ],
  itinerary: [
    { id: "day-1", dayNumber: 1, title: "Arrive", description: "Meet the group", meals: "Dinner", accommodation: "Hotel", imageUrl: "https://example.com/day.jpg" },
  ],
  inclusions: [{ id: "inc-1", label: "Stay" }],
  exclusions: [{ id: "exc-1", label: "Flights" }],
  faqs: [{ id: "faq-1", question: "Pickup?", answer: "Srinagar" }],
  pricing: [
    { id: "price-1", adultPricePaise: 2500000, roomType: { name: "Triple", occupancy: 3 } },
    { id: "price-2", adultPricePaise: 2750000, roomType: { name: "Double", occupancy: 2 } },
  ],
  departures: [
    {
      id: "22222222-2222-4222-8222-222222222222",
      startDate: "2026-12-26T04:00:00.000Z",
      endDate: "2026-12-31T04:00:00.000Z",
      pickupLocation: "Srinagar",
      capacity: 18,
      seatsAvailable: 4,
      status: "FILLING_FAST",
    },
  ],
  reviews: [{ id: "rev-1", rating: 5, body: "Loved it", user: { fullName: "Asha" } }],
  related: [tripCard],
};

export const publicSettings: PublicSettings = {
  brandName: "The Travel Diaries",
  ownerName: "Amit Kumar",
  phone: "9103369258",
  whatsapp: "9103369258",
  email: "workwiththetraveldiaries@gmail.com",
  defaultAdvancePaise: 100,
  upiId: "owner@upi",
  tagline: "Every Journey Has a Story. Let's Create Yours.",
  heroImageUrl: "/places/manali.jpg",
  heroEyebrow: "The Travel Diaries",
  searchPlaceholder: "Where do you want to go?",
  groupAgeValue: "18-40",
  groupAgeLabel: "Typical group age",
  featuredTitle: "Featured trips",
  bestsellersTitle: "On offer",
  upcomingTitle: "Upcoming departures",
  internationalTitle: "International",
  destinationsTitle: "Destinations",
  customTitle: "Customized and corporate trips",
  customBody: "Private groups can ask for a planned itinerary.",
  customCta: "Request a custom trip",
  corporateCta: "Corporate enquiry",
  valueProp1: "Trip captains",
  valueProp2: "Safe group travel",
  valueProp3: "Clear pricing",
  valueProp4: "Support on call",
  storiesTitle: "Traveller stories",
  blogsTitle: "Travel notes",
  faqTitle: "Have any doubts?",
  tripsPageTitle: "Explore trips",
  tripsPageIntro: "Filter by destination, month, budget, and trip style.",
};

export const catalogFilters: CatalogFilters = {
  categories: [
    { id: "cat-1", name: "Backpacking", slug: "backpacking" },
    { id: "cat-2", name: "Treks", slug: "treks" },
  ],
  destinations: [{ id: "dest-1", name: "Kashmir", slug: "kashmir", scope: "DOMESTIC" }],
  durations: [6, 7],
  maxPrices: [2500000, 4000000],
  months: [12, 1],
};

export const homePayload: HomePayload = {
  featured: [tripCard],
  bestsellers: [tripCard],
  categoryRows: [
    { id: "cat-1", name: "Backpacking", slug: "backpacking", trips: [tripCard] },
    { id: "cat-2", name: "Treks", slug: "treks", trips: [{ ...tripCard, id: "trek-1", slug: "kedarkantha", title: "Kedarkantha" }] },
  ],
  international: [{ ...tripCard, id: "intl-1", slug: "bali", title: "Bali", destination: { ...tripCard.destination, name: "Bali", slug: "bali", scope: "INTERNATIONAL" } }],
  upcoming: [
    {
      id: "batch-1",
      startDate: "2026-12-26T04:00:00.000Z",
      endDate: "2026-12-31T04:00:00.000Z",
      seatsAvailable: 4,
      status: "OPEN",
      trip: { ...tripCard, destination: { name: "Kashmir", slug: "kashmir", scope: "DOMESTIC", region: "North" } },
    },
    {
      id: "batch-2",
      startDate: "2027-01-09T04:00:00.000Z",
      endDate: "2027-01-16T04:00:00.000Z",
      seatsAvailable: 8,
      status: "OPEN",
      trip: {
        ...tripCard,
        id: "intl-1",
        slug: "bali",
        title: "Bali",
        destination: { name: "Bali", slug: "bali", scope: "INTERNATIONAL", region: null },
      },
    },
  ],
  categories: [
    { id: "cat-1", name: "Backpacking", slug: "backpacking" },
    { id: "cat-2", name: "Customized", slug: "customized" },
  ],
  testimonials: [{ id: "t-1", authorName: "Riya", quote: "Great trip", tripName: "Kashmir" }],
  faqs: [{ id: "faq-1", question: "How do I book?", answer: "Reserve with advance." }],
  blogs: [{ id: "blog-1", title: "Packing for snow", slug: "packing-for-snow", excerpt: "Layers", body: "Carry thermals.", coverImageUrl: "https://example.com/blog.jpg" }],
  destinations: [destination],
  cms: publicSettings,
  banners: [{ id: "ban-1", title: "Winter offer", subtitle: "Save on snow trips", imageUrl: "https://example.com/banner.jpg", ctaLabel: "See trips", ctaHref: "/trips" }],
  sections: [{ id: "sec-1", key: "why-us", title: "Why travel with us", body: "Small groups and clear pricing." }],
  stats: { reviews: 12, trips: 14, destinations: 10, travellersLabel: "Group departures" },
};

export const booking: Booking = {
  id: "33333333-3333-4333-8333-333333333333",
  bookingNumber: "TTD-1",
  status: "PENDING_PAYMENT",
  occupancy: "Triple",
  travellerCount: 1,
  payableNowPaise: 100,
  totalPaise: 2500000,
  amountPaidPaise: 0,
  trip: { title: "Kashmir Winter Journey", slug: "kashmir-winter-journey" },
  batch: { startDate: "2026-12-26T04:00:00.000Z", endDate: "2026-12-31T04:00:00.000Z" },
};

export const quote: Quote = {
  travellerCount: 1,
  occupancy: "Triple",
  unitPricePaise: 2500000,
  subtotalPaise: 2500000,
  advancePaise: 100,
  remainingPaise: 2499900,
  seatsAvailable: 4,
};
