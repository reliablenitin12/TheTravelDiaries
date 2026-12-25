import axios from "axios";
import { getToken } from "../lib/auth";
import type { ApiResponse } from "../types/api";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "/api/v1",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

async function get<T>(path: string) {
  const { data } = await api.get<ApiResponse<T>>(path);
  return data.data;
}

async function send<T>(method: "post" | "patch" | "put" | "delete", path: string, body?: unknown) {
  const { data } = await api.request<ApiResponse<T>>({ method, url: path, data: body });
  return data.data;
}

export type AdminDashboard = {
  newEnquiries: number;
  bookings: number;
  payments: number;
  users: number;
  trips: number;
  unreadNotifications: number;
  capturedPaise: number;
};

export const getAdminDashboard = () => get<AdminDashboard>("/admin/dashboard");
export const getAdminEnquiries = () => get<Array<Record<string, unknown>>>("/admin/enquiries");
export const updateAdminEnquiry = (id: string, payload: string | Record<string, unknown>) =>
  send("patch", `/admin/enquiries/${id}`, typeof payload === "string" ? { status: payload } : payload);
export const deleteAdminEnquiry = (id: string) => send("delete", `/admin/enquiries/${id}`);
export const getAdminNotifications = () => get<Array<Record<string, unknown>>>("/admin/notifications");
export const createAdminNotification = (payload: { userId: string; title: string; body: string }) =>
  send("post", "/admin/notifications", payload);
export const updateAdminNotification = (id: string, payload: boolean | Record<string, unknown>) =>
  send("patch", `/admin/notifications/${id}`, typeof payload === "boolean" ? { isRead: payload } : payload);
export const deleteAdminNotification = (id: string) => send("delete", `/admin/notifications/${id}`);
export const markAdminNotificationsRead = () => send("post", "/admin/notifications/read-all");
export const getAdminBookings = () => get<Array<Record<string, unknown>>>("/admin/bookings");
export const updateAdminBooking = (id: string, status: string, note?: string) => send("patch", `/admin/bookings/${id}`, { status, note });
export const updateAdminBookingTravellers = (id: string, travellers: Array<Record<string, unknown>>) =>
  send("patch", `/admin/bookings/${id}`, { travellers });
export const recordAdminPayment = (id: string, amountPaise: number, note?: string) =>
  send("post", `/admin/bookings/${id}/payments`, { amountPaise, note });
export const getAdminPayments = () => get<Array<Record<string, unknown>>>("/admin/payments");
export const updateAdminPayment = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/payments/${id}`, payload);
export const confirmAdminPayment = (id: string) => send("post", `/admin/payments/${id}/confirm`);
export const rejectAdminPayment = (id: string) => send("post", `/admin/payments/${id}/reject`);
export const deleteAdminPayment = (id: string) => send("delete", `/admin/payments/${id}`);
export const deleteAdminUser = (id: string) => send("delete", `/admin/users/${id}`);
export const getAdminUsers = () => get<Array<Record<string, unknown>>>("/admin/users");
export const createAdminUser = (payload: Record<string, unknown>) => send("post", "/admin/users", payload);
export const updateAdminUser = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/users/${id}`, payload);
export const getAdminDestinations = () => get<Array<Record<string, unknown>>>("/admin/destinations");
export const createAdminDestination = (payload: Record<string, unknown>) => send("post", "/admin/destinations", payload);
export const updateAdminDestination = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/destinations/${id}`, payload);
export const deleteAdminDestination = (id: string) => send("delete", `/admin/destinations/${id}`);
export const getAdminTrips = () => get<Array<Record<string, unknown>>>("/admin/trips");
export const getAdminTrip = (id: string) => get<Record<string, unknown>>(`/admin/trips/${id}`);
export const createAdminTrip = (payload: Record<string, unknown>) => send("post", "/admin/trips", payload);
export const updateAdminTrip = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/trips/${id}`, payload);
export const deleteAdminTrip = (id: string) => send("delete", `/admin/trips/${id}`);
export const saveAdminItinerary = (id: string, days: unknown) => send("put", `/admin/trips/${id}/itinerary`, days);
export const saveAdminTripLists = (id: string, payload: Record<string, unknown>) => send("put", `/admin/trips/${id}/lists`, payload);
export const saveAdminTripPricing = (id: string, payload: unknown) => send("put", `/admin/trips/${id}/pricing`, payload);
export const createAdminDeparture = (tripId: string, payload: Record<string, unknown>) =>
  send("post", `/admin/trips/${tripId}/departures`, payload);
export const updateAdminDeparture = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/departures/${id}`, payload);
export const deleteAdminDeparture = (id: string) => send("delete", `/admin/departures/${id}`);
export const getAdminReviews = () => get<Array<Record<string, unknown>>>("/admin/reviews");
export const createAdminReview = (payload: Record<string, unknown>) => send("post", "/admin/reviews", payload);
export const updateAdminReview = (id: string, payload: boolean | Record<string, unknown>) =>
  send("patch", `/admin/reviews/${id}`, typeof payload === "boolean" ? { isPublished: payload } : payload);
export const deleteAdminReview = (id: string) => send("delete", `/admin/reviews/${id}`);
export const getAdminBlogs = () => get<Array<Record<string, unknown>>>("/admin/blogs");
export const createAdminBlog = (payload: Record<string, unknown>) => send("post", "/admin/blogs", payload);
export const updateAdminBlog = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/blogs/${id}`, payload);
export const deleteAdminBlog = (id: string) => send("delete", `/admin/blogs/${id}`);
export const getAdminFaqs = () => get<Array<Record<string, unknown>>>("/admin/faqs");
export const createAdminFaq = (payload: Record<string, unknown>) => send("post", "/admin/faqs", payload);
export const updateAdminFaq = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/faqs/${id}`, payload);
export const deleteAdminFaq = (id: string) => send("delete", `/admin/faqs/${id}`);
export const getAdminPages = () => get<Array<Record<string, unknown>>>("/admin/pages");
export const saveAdminPage = (key: string, payload: { title: string; body: string }) => send("put", `/admin/pages/${key}`, payload);
export const getAdminCoupons = () => get<Array<Record<string, unknown>>>("/admin/coupons");
export const createAdminCoupon = (payload: Record<string, unknown>) => send("post", "/admin/coupons", payload);
export const updateAdminCoupon = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/coupons/${id}`, payload);
export const deleteAdminCoupon = (id: string) => send("delete", `/admin/coupons/${id}`);
export const getAdminNewsletter = () => get<Array<Record<string, unknown>>>("/admin/newsletter");
export const deleteAdminSubscriber = (id: string) => send("delete", `/admin/newsletter/${id}`);
export const getAdminSettings = () => get<Record<string, string>>("/admin/settings");
export const saveAdminSettings = (payload: Record<string, string>) => send("put", "/admin/settings", payload);
export const getAdminAudit = () => get<Array<Record<string, unknown>>>("/admin/audit");
export const getAdminTickets = () => get<Array<Record<string, unknown>>>("/admin/tickets");
export const createAdminTicket = (payload: Record<string, unknown>) => send("post", "/admin/tickets", payload);
export const updateAdminTicket = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/tickets/${id}`, payload);
export const deleteAdminTicket = (id: string) => send("delete", `/admin/tickets/${id}`);
export const getAdminTestimonials = () => get<Array<Record<string, unknown>>>("/admin/testimonials");
export const createAdminTestimonial = (payload: Record<string, unknown>) => send("post", "/admin/testimonials", payload);
export const updateAdminTestimonial = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/testimonials/${id}`, payload);
export const deleteAdminTestimonial = (id: string) => send("delete", `/admin/testimonials/${id}`);
export const getAdminCategories = () => get<Array<Record<string, unknown>>>("/admin/categories");
export const createAdminCategory = (payload: Record<string, unknown>) => send("post", "/admin/categories", payload);
export const updateAdminCategory = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/categories/${id}`, payload);
export const deleteAdminCategory = (id: string) => send("delete", `/admin/categories/${id}`);
export const getAdminUploads = () => get<Array<Record<string, unknown>>>("/admin/uploads");
export const deleteAdminUpload = (id: string) => send("delete", `/admin/uploads/${id}`);

export const getAdminBanners = () => get<Array<Record<string, unknown>>>("/admin/banners");
export const createAdminBanner = (payload: Record<string, unknown>) => send("post", "/admin/banners", payload);
export const updateAdminBanner = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/banners/${id}`, payload);
export const deleteAdminBanner = (id: string) => send("delete", `/admin/banners/${id}`);
export const getAdminSections = () => get<Array<Record<string, unknown>>>("/admin/sections");
export const createAdminSection = (payload: Record<string, unknown>) => send("post", "/admin/sections", payload);
export const updateAdminSection = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/sections/${id}`, payload);
export const deleteAdminSection = (id: string) => send("delete", `/admin/sections/${id}`);
export const getAdminTripTypes = () => get<Array<Record<string, unknown>>>("/admin/trip-types");
export const createAdminTripType = (payload: Record<string, unknown>) => send("post", "/admin/trip-types", payload);
export const updateAdminTripType = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/trip-types/${id}`, payload);
export const deleteAdminTripType = (id: string) => send("delete", `/admin/trip-types/${id}`);
export const getAdminRefunds = () => get<Array<Record<string, unknown>>>("/admin/refunds");
export const createAdminRefund = (payload: Record<string, unknown>) => send("post", "/admin/refunds", payload);
export const updateAdminRefund = (id: string, payload: Record<string, unknown>) => send("patch", `/admin/refunds/${id}`, payload);
export const deleteAdminRefund = (id: string) => send("delete", `/admin/refunds/${id}`);
export const getAdminWishlists = () => get<Array<Record<string, unknown>>>("/admin/wishlists");
export const deleteAdminWishlist = (userId: string, tripId: string) => send("delete", `/admin/wishlists/${userId}/${tripId}`);
export const getAdminHolds = () => get<Array<Record<string, unknown>>>("/admin/holds");
export const deleteAdminHold = (id: string) => send("delete", `/admin/holds/${id}`);

export async function uploadAdminImage(file: File) {
  const data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  return send<{ url: string; id: string }>("post", "/admin/uploads", {
    mimeType: file.type,
    data,
    filename: file.name,
  });
}
