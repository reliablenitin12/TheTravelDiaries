import { beforeEach, describe, expect, it, vi } from "vitest";

const get = vi.fn();
const post = vi.fn();
const patch = vi.fn();
const del = vi.fn();
let interceptor: ((config: { headers: Record<string, string> }) => { headers: Record<string, string> }) | undefined;

vi.mock("axios", () => ({
  default: {
    create: () => ({
      get,
      post,
      patch,
      delete: del,
      interceptors: {
        request: {
          use: (fn: (config: { headers: Record<string, string> }) => { headers: Record<string, string> }) => {
            interceptor = fn;
          },
        },
      },
    }),
  },
}));

describe("api client", () => {
  beforeEach(() => {
    get.mockResolvedValue({ data: { data: { ok: true } } });
    post.mockResolvedValue({ data: { data: { ok: true } } });
    patch.mockResolvedValue({ data: { data: { ok: true } } });
    del.mockResolvedValue({ data: { data: { ok: true } } });
  });

  it("calls every public and account endpoint", async () => {
    const api = await import("../services/api");
    await api.getPublicSettings();
    await api.getHome();
    await api.getTrips({ q: "Kashmir" });
    await api.getCategories();
    await api.getCatalogFilters();
    await api.getTrip("kashmir-winter-journey");
    await api.getDestinations();
    await api.getDestination("kashmir");
    await api.getFaqs();
    await api.getReviews();
    await api.getBlogs();
    await api.getBlog("packing-for-snow");
    await api.getPage("terms");
    await api.submitEnquiry({ type: "CONTACT" });
    await api.subscribeNewsletter("a@b.c");
    await api.login("a@b.c", "password1");
    await api.register({ fullName: "Asha", email: "a@b.c", password: "password1" });
    expect(api.oauthStartUrl("google")).toContain("/auth/oauth/google");
    await api.getAuthProviders();
    await api.getMe();
    await api.exchangeOAuth("abcdefghijklmnopqrstuvwxyz");
    await api.quoteBooking({ tripId: "t", batchId: "b", occupancy: "Triple", travellerCount: 1 });
    await api.createBooking({ tripId: "t", batchId: "b", occupancy: "Triple", travellers: [{ fullName: "Asha" }] });
    await api.getBookingPayment("book-1");
    await api.getMyBooking("book-1");
    await api.payAdvance("book-1", { provider: "phonepe", upiReference: "UPI123456", amountPaise: 100 });
    await api.applyCoupon("book-1", "TTD500");
    await api.cancelBooking("book-1");
    await api.updateProfile({ fullName: "Asha" });
    await api.getMyBookings();
    await api.getWishlist();
    await api.addWishlist("trip-1");
    await api.removeWishlist("trip-1");
    expect(get).toHaveBeenCalled();
    expect(post).toHaveBeenCalled();
    expect(patch).toHaveBeenCalled();
    expect(del).toHaveBeenCalled();
    sessionStorage.setItem("ttd_token", "abc");
    expect(interceptor?.({ headers: {} }).headers.Authorization).toBe("Bearer abc");
    sessionStorage.removeItem("ttd_token");
    expect(interceptor?.({ headers: {} }).headers.Authorization).toBeUndefined();
  });
});
