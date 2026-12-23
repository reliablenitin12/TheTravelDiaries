import { beforeEach, describe, expect, it, vi } from "vitest";

const get = vi.fn();
const request = vi.fn();
let interceptor: ((config: { headers: Record<string, string> }) => { headers: Record<string, string> }) | undefined;

vi.mock("axios", () => ({
  default: {
    create: () => ({
      get,
      request,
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

describe("admin api client", () => {
  beforeEach(() => {
    get.mockResolvedValue({ data: { data: { ok: true } } });
    request.mockResolvedValue({ data: { data: { ok: true } } });
  });

  it("calls every Super Admin endpoint", async () => {
    const api = await import("../services/adminApi");
    await api.getAdminDashboard();
    await api.getAdminEnquiries();
    await api.updateAdminEnquiry("e1", "RESOLVED");
    await api.updateAdminEnquiry("e1", { name: "Asha" });
    await api.deleteAdminEnquiry("e1");
    await api.getAdminNotifications();
    await api.createAdminNotification({ userId: "u1", title: "Hi", body: "Hello" });
    await api.updateAdminNotification("n1", true);
    await api.updateAdminNotification("n1", { title: "Updated" });
    await api.deleteAdminNotification("n1");
    await api.markAdminNotificationsRead();
    await api.getAdminBookings();
    await api.updateAdminBooking("b1", "CONFIRMED");
    await api.recordAdminPayment("b1", 100000);
    await api.getAdminPayments();
    await api.getAdminUsers();
    await api.createAdminUser({ email: "a@b.c" });
    await api.updateAdminUser("u1", { status: "ACTIVE" });
    await api.getAdminDestinations();
    await api.createAdminDestination({ name: "Hills" });
    await api.updateAdminDestination("d1", { isPublished: true });
    await api.deleteAdminDestination("d1");
    await api.getAdminTrips();
    await api.getAdminTrip("t1");
    await api.createAdminTrip({ title: "Trip" });
    await api.updateAdminTrip("t1", { title: "Trip" });
    await api.deleteAdminTrip("t1");
    await api.saveAdminItinerary("t1", []);
    await api.saveAdminTripLists("t1", { inclusions: [] });
    await api.saveAdminTripPricing("t1", []);
    await api.createAdminDeparture("t1", { capacity: 12 });
    await api.updateAdminDeparture("dep1", { status: "OPEN" });
    await api.deleteAdminDeparture("dep1");
    await api.getAdminReviews();
    await api.updateAdminReview("r1", true);
    await api.updateAdminReview("r1", { body: "Loved it" });
    await api.deleteAdminReview("r1");
    await api.getAdminBlogs();
    await api.createAdminBlog({ title: "Blog" });
    await api.updateAdminBlog("bl1", { isPublished: true });
    await api.deleteAdminBlog("bl1");
    await api.getAdminFaqs();
    await api.createAdminFaq({ question: "Q?", answer: "A." });
    await api.updateAdminFaq("f1", { isPublished: true });
    await api.deleteAdminFaq("f1");
    await api.getAdminPages();
    await api.saveAdminPage("terms", { title: "Terms", body: "Advance first." });
    await api.getAdminCoupons();
    await api.createAdminCoupon({ code: "TTD100" });
    await api.updateAdminCoupon("c1", { isActive: true });
    await api.deleteAdminCoupon("c1");
    await api.getAdminNewsletter();
    await api.deleteAdminSubscriber("s1");
    await api.getAdminSettings();
    await api.saveAdminSettings({ phone: "9103369258" });
    await api.getAdminAudit();
    await api.getAdminTickets();
    await api.createAdminTicket({ subject: "Help", message: "Need help" });
    await api.updateAdminTicket("tk1", { status: "RESOLVED" });
    await api.deleteAdminTicket("tk1");
    await api.getAdminTestimonials();
    await api.createAdminTestimonial({ authorName: "Asha", quote: "Loved it" });
    await api.updateAdminTestimonial("tm1", { isPublished: true });
    await api.deleteAdminTestimonial("tm1");
    await api.updateAdminPayment("p1", { status: "REFUNDED" });
    await api.deleteAdminPayment("p1");
    await api.deleteAdminUser("u1");
    await api.createAdminReview({ body: "Loved it" });
    await api.getAdminCategories();
    await api.createAdminCategory({ name: "Weekend" });
    await api.updateAdminCategory("cat-1", { name: "Weekend" });
    await api.deleteAdminCategory("cat-1");
    await api.getAdminUploads();
    await api.deleteAdminUpload("up-1");
    await api.uploadAdminImage(new File(["abc"], "photo.png", { type: "image/png" }));
    expect(get).toHaveBeenCalled();
    expect(request).toHaveBeenCalled();
    localStorage.setItem("ttd_token", "admin-token");
    expect(interceptor?.({ headers: {} }).headers.Authorization).toBe("Bearer admin-token");
    localStorage.removeItem("ttd_token");
    expect(interceptor?.({ headers: {} }).headers.Authorization).toBeUndefined();
  });
});
