import axios from "axios";
import { getToken } from "../lib/auth";
import type {
  ApiResponse,
  Booking,
  PaymentCheckout,
  CatalogFilters,
  Destination,
  HomePayload,
  PublicSettings,
  Quote,
  TripCard,
  TripDetail,
} from "../types/api";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function getPublicSettings() {
  const { data } = await api.get<ApiResponse<PublicSettings>>("/settings/public");
  return data.data;
}

export async function getHome() {
  const { data } = await api.get<ApiResponse<HomePayload>>("/home");
  return data.data;
}

export async function getTrips(params?: Record<string, string | undefined>) {
  const { data } = await api.get<ApiResponse<TripCard[]>>("/trips", { params });
  return data.data;
}

export async function getCategories() {
  const { data } = await api.get<ApiResponse<Array<{ id: string; name: string; slug: string }>>>("/categories");
  return data.data;
}

export async function getCatalogFilters() {
  const { data } = await api.get<ApiResponse<CatalogFilters>>("/catalog/filters");
  return data.data;
}

export async function getTrip(slug: string) {
  const { data } = await api.get<ApiResponse<TripDetail>>(`/trips/${slug}`);
  return data.data;
}

export async function getDestinations() {
  const { data } = await api.get<ApiResponse<Destination[]>>("/destinations");
  return data.data;
}

export async function getDestination(slug: string) {
  const { data } = await api.get<ApiResponse<Destination>>(`/destinations/${slug}`);
  return data.data;
}

export async function getFaqs() {
  const { data } = await api.get<ApiResponse<HomePayload["faqs"]>>("/faqs");
  return data.data;
}

export async function getReviews() {
  const { data } = await api.get<ApiResponse<Array<{ id: string; rating: number; body: string; user: { fullName: string }; trip: { title: string; slug: string } }>>>("/reviews");
  return data.data;
}

export async function getBlogs() {
  const { data } = await api.get<ApiResponse<HomePayload["blogs"]>>("/blogs");
  return data.data;
}

export async function getBlog(slug: string) {
  const { data } = await api.get<ApiResponse<HomePayload["blogs"][number] & { body: string; coverImageUrl?: string | null }>>(`/blogs/${slug}`);
  return data.data;
}

export async function getPage(key: string) {
  const { data } = await api.get<ApiResponse<{ key: string; title: string; body: string }>>(`/pages/${key}`);
  return data.data;
}

export async function submitEnquiry(payload: Record<string, unknown>) {
  const { data } = await api.post<ApiResponse<{ id: string }>>("/enquiries", payload);
  return data.data;
}

export async function subscribeNewsletter(email: string) {
  const { data } = await api.post("/newsletter", { email });
  return data.data;
}

export async function login(email: string, password: string) {
  const { data } = await api.post<ApiResponse<{ token: string; user: { id: string; email: string; fullName: string; roles?: string[] } }>>(
    "/auth/login",
    {
      email,
      password,
    },
  );
  return data.data;
}

export async function getMe() {
  const { data } = await api.get<ApiResponse<{ id: string; email: string; fullName: string; roles?: string[] }>>("/auth/me");
  return data.data;
}

export function oauthStartUrl(provider: "google" | "facebook" | "instagram") {
  const base = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";
  return `${base.replace(/\/$/, "")}/auth/oauth/${provider}`;
}

export async function getAuthProviders() {
  const { data } = await api.get<ApiResponse<{ google: boolean; facebook: boolean; instagram: boolean }>>("/auth/providers");
  return data.data;
}

export async function exchangeOAuth(code: string) {
  const { data } = await api.post<ApiResponse<{ token: string; user: { id: string; email: string; fullName: string; roles?: string[] } }>>(
    "/auth/oauth/exchange",
    { code },
  );
  return data.data;
}

export async function register(payload: { fullName: string; email: string; phone?: string; password: string }) {
  const { data } = await api.post<ApiResponse<{ token: string; user: { id: string; email: string; fullName: string; roles?: string[] } }>>(
    "/auth/register",
    payload,
  );
  return data.data;
}

export async function quoteBooking(payload: { tripId: string; batchId: string; occupancy: string; travellerCount: number }) {
  const { data } = await api.post<ApiResponse<Quote>>("/bookings/quote", payload);
  return data.data;
}

export async function createBooking(payload: {
  tripId: string;
  batchId: string;
  occupancy: string;
  travellers: { fullName: string; email?: string; phone?: string }[];
}) {
  const { data } = await api.post<ApiResponse<Booking>>("/bookings", payload);
  return data.data;
}

export async function getBookingPayment(bookingId: string) {
  const { data } = await api.get<ApiResponse<PaymentCheckout>>(`/bookings/${bookingId}/payment`);
  return data.data;
}

export async function getMyBooking(bookingId: string) {
  const { data } = await api.get<ApiResponse<Booking>>(`/me/bookings/${bookingId}`);
  return data.data;
}

export async function payAdvance(bookingId: string, payload: { provider: string; upiReference: string; amountPaise?: number }) {
  const { data } = await api.post<ApiResponse<Booking>>(`/bookings/${bookingId}/pay-advance`, payload);
  return data.data;
}

export async function applyCoupon(bookingId: string, code: string) {
  const { data } = await api.post<ApiResponse<Booking>>(`/bookings/${bookingId}/coupon`, { code });
  return data.data;
}

export async function cancelBooking(bookingId: string) {
  const { data } = await api.post<ApiResponse<Booking>>(`/me/bookings/${bookingId}/cancel`);
  return data.data;
}

export async function updateProfile(payload: { fullName?: string; phone?: string }) {
  const { data } = await api.patch<ApiResponse<{ id: string; email: string; fullName: string; phone: string | null }>>("/me", payload);
  return data.data;
}

export async function getMyBookings() {
  const { data } = await api.get<ApiResponse<Booking[]>>("/me/bookings");
  return data.data;
}

export async function getWishlist() {
  const { data } = await api.get<ApiResponse<TripCard[]>>("/me/wishlist");
  return data.data;
}

export async function addWishlist(tripId: string) {
  const { data } = await api.post("/me/wishlist", { tripId });
  return data.data;
}

export async function removeWishlist(tripId: string) {
  const { data } = await api.delete(`/me/wishlist/${tripId}`);
  return data.data;
}
