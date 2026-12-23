import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setSession } from "../lib/auth";
import { AdminConsole } from "../pages/admin/AdminConsole";
import { renderPage, renderRoute } from "./render";

vi.mock("../services/api", () => ({
  getMe: vi.fn(),
}));

vi.mock("../services/adminApi", () => ({
  getAdminDashboard: vi.fn(),
  getAdminEnquiries: vi.fn(),
  updateAdminEnquiry: vi.fn(),
  deleteAdminEnquiry: vi.fn(),
  getAdminNotifications: vi.fn(),
  createAdminNotification: vi.fn(),
  updateAdminNotification: vi.fn(),
  deleteAdminNotification: vi.fn(),
  markAdminNotificationsRead: vi.fn(),
  getAdminBookings: vi.fn(),
  updateAdminBooking: vi.fn(),
  recordAdminPayment: vi.fn(),
  getAdminPayments: vi.fn(),
  updateAdminPayment: vi.fn(),
  deleteAdminPayment: vi.fn(),
  getAdminUsers: vi.fn(),
  createAdminUser: vi.fn(),
  updateAdminUser: vi.fn(),
  deleteAdminUser: vi.fn(),
  getAdminDestinations: vi.fn(),
  createAdminDestination: vi.fn(),
  updateAdminDestination: vi.fn(),
  deleteAdminDestination: vi.fn(),
  getAdminTrips: vi.fn(),
  getAdminTrip: vi.fn(),
  createAdminTrip: vi.fn(),
  updateAdminTrip: vi.fn(),
  deleteAdminTrip: vi.fn(),
  saveAdminItinerary: vi.fn(),
  saveAdminTripLists: vi.fn(),
  saveAdminTripPricing: vi.fn(),
  createAdminDeparture: vi.fn(),
  updateAdminDeparture: vi.fn(),
  deleteAdminDeparture: vi.fn(),
  getAdminReviews: vi.fn(),
  createAdminReview: vi.fn(),
  updateAdminReview: vi.fn(),
  deleteAdminReview: vi.fn(),
  getAdminBlogs: vi.fn(),
  createAdminBlog: vi.fn(),
  updateAdminBlog: vi.fn(),
  deleteAdminBlog: vi.fn(),
  getAdminFaqs: vi.fn(),
  createAdminFaq: vi.fn(),
  updateAdminFaq: vi.fn(),
  deleteAdminFaq: vi.fn(),
  getAdminPages: vi.fn(),
  saveAdminPage: vi.fn(),
  getAdminCoupons: vi.fn(),
  createAdminCoupon: vi.fn(),
  updateAdminCoupon: vi.fn(),
  deleteAdminCoupon: vi.fn(),
  getAdminNewsletter: vi.fn(),
  deleteAdminSubscriber: vi.fn(),
  getAdminSettings: vi.fn(),
  saveAdminSettings: vi.fn(),
  getAdminAudit: vi.fn(),
  getAdminTickets: vi.fn(),
  createAdminTicket: vi.fn(),
  updateAdminTicket: vi.fn(),
  deleteAdminTicket: vi.fn(),
  getAdminTestimonials: vi.fn(),
  createAdminTestimonial: vi.fn(),
  updateAdminTestimonial: vi.fn(),
  deleteAdminTestimonial: vi.fn(),
  getAdminCategories: vi.fn(),
  createAdminCategory: vi.fn(),
  updateAdminCategory: vi.fn(),
  deleteAdminCategory: vi.fn(),
  getAdminUploads: vi.fn(),
  deleteAdminUpload: vi.fn(),
  uploadAdminImage: vi.fn(),
}));

const trip = {
  id: "trip-1",
  title: "Kashmir Winter Journey",
  status: "PUBLISHED",
  summary: "Snow",
  description: "A winter trip",
  startingPricePaise: 2500000,
  heroImageUrl: "/places/manali.jpg",
  isFeatured: true,
  itinerary: [{ id: "d1", title: "Arrive", description: "Meet in Srinagar", meals: "Dinner", accommodation: "Hotel" }],
  inclusions: [{ label: "Stay" }],
  exclusions: [{ label: "Lunch" }],
  images: [{ url: "/places/manali.jpg" }],
  departures: [{ id: "dep-1", startDate: "2026-12-26T04:00:00.000Z", seatsAvailable: 4, status: "FILLING_FAST" }],
};

describe("super admin console", () => {
  beforeEach(async () => {
    const api = await import("../services/adminApi");
    vi.mocked(api.getAdminDashboard).mockResolvedValue({
      newEnquiries: 1,
      bookings: 2,
      payments: 3,
      users: 4,
      trips: 5,
      unreadNotifications: 6,
      capturedPaise: 100000,
    });
    vi.mocked(api.getAdminEnquiries).mockResolvedValue([
      { id: "e1", name: "Asha", type: "CONTACT", status: "NEW", email: "a@b.c", phone: "9876543210", destination: "Kashmir", message: "Call me" },
    ]);
    vi.mocked(api.getAdminNotifications).mockResolvedValue([
      { id: "n1", title: "New query", body: "Asha wrote in", isRead: false, user: { email: "admin@ttd" } },
    ]);
    vi.mocked(api.getAdminBookings).mockResolvedValue([
      {
        id: "b1",
        bookingNumber: "TTD1",
        status: "PENDING_PAYMENT",
        totalPaise: 2500000,
        amountPaidPaise: 0,
        user: { fullName: "Asha" },
        trip: { title: "Kashmir" },
      },
    ]);
    vi.mocked(api.getAdminPayments).mockResolvedValue([
      { id: "p1", amountPaise: 100000, status: "CAPTURED", createdAt: "2026-12-26T04:00:00.000Z", booking: { user: { fullName: "Asha" }, trip: { title: "Kashmir" } } },
    ]);
    vi.mocked(api.getAdminUsers).mockResolvedValue([{ id: "u1", fullName: "Asha", email: "a@b.c", status: "ACTIVE", roles: ["SUPER_ADMIN"] }]);
    vi.mocked(api.getAdminDestinations).mockResolvedValue([{ id: "d1", name: "Kashmir", slug: "kashmir", scope: "DOMESTIC", summary: "Valley", description: "Valley trip", isPublished: true }]);
    vi.mocked(api.getAdminTrips).mockResolvedValue([{ id: "trip-1", title: "Kashmir Winter Journey", status: "PUBLISHED" }]);
    vi.mocked(api.getAdminTrip).mockResolvedValue(trip);
    vi.mocked(api.getAdminTickets).mockResolvedValue([{ id: "tk1", subject: "Invoice", status: "OPEN" }]);
    vi.mocked(api.getAdminReviews).mockResolvedValue([{ id: "r1", body: "Loved it", isPublished: true, user: { fullName: "Asha" }, trip: { title: "Kashmir" } }]);
    vi.mocked(api.getAdminBlogs).mockResolvedValue([{ id: "bl1", title: "Packing", slug: "packing", excerpt: "Layers", body: "Carry thermals.", isPublished: true }]);
    vi.mocked(api.getAdminFaqs).mockResolvedValue([{ id: "f1", question: "How do I book?", answer: "Reserve with advance.", isPublished: true }]);
    vi.mocked(api.getAdminPages).mockResolvedValue([{ key: "terms", title: "Terms", body: "Advance first." }]);
    vi.mocked(api.getAdminTestimonials).mockResolvedValue([{ id: "tm1", authorName: "Asha", quote: "Great trip", tripName: "Kashmir", isPublished: true }]);
    vi.mocked(api.getAdminNewsletter).mockResolvedValue([{ id: "s1", email: "news@example.com" }]);
    vi.mocked(api.getAdminCategories).mockResolvedValue([{ id: "cat-1", name: "Backpacking", slug: "backpacking" }]);
    vi.mocked(api.getAdminUploads).mockResolvedValue([{ id: "up-1", url: "/uploads/demo.jpg" }]);
    vi.mocked(api.getAdminCoupons).mockResolvedValue([{ id: "c1", code: "TTD500", isActive: true, amountOffPaise: 50000 }]);
    vi.mocked(api.getAdminSettings).mockResolvedValue({
      ownerName: "Amit Kumar",
      phone: "9103369258",
      whatsapp: "9103369258",
      email: "workwiththetraveldiaries@gmail.com",
      defaultAdvancePaise: "100000",
      tagline: "Every Journey Has a Story. Let's Create Yours.",
    });
    vi.mocked(api.getAdminAudit).mockResolvedValue([{ id: "a1", action: "trip.update", entityType: "Trip", actor: { email: "admin@ttd" } }]);
    for (const value of Object.values(api)) {
      if (typeof value === "function" && "mockResolvedValue" in value) {
        const mocked = value as ReturnType<typeof vi.fn>;
        if (!mocked.getMockImplementation() && mocked.mock.calls.length === 0 && mocked.mock.results.length === 0) {
          mocked.mockResolvedValue({ id: "ok" });
        }
      }
    }
  });

  it("asks guests to login and blocks travellers", async () => {
    renderRoute("/admin", <AdminConsole />, "/admin");
    expect(await screen.findByText("Login screen")).toBeInTheDocument();

    setSession("token", { id: "1", email: "a@b.c", fullName: "Asha", roles: [] });
    const api = await import("../services/api");
    vi.mocked(api.getMe).mockResolvedValue({ id: "1", email: "a@b.c", fullName: "Asha", roles: [] });
    renderPage(<AdminConsole />);
    expect(await screen.findByText("Super Admin only")).toBeInTheDocument();

    vi.mocked(api.getMe).mockResolvedValue({ id: "9", email: "admin@ttd", fullName: "Amit", roles: ["SUPER_ADMIN"] });
    renderPage(<AdminConsole />);
    expect(await screen.findByText("Today at a glance")).toBeInTheDocument();
  });

  it("lets Super Admin work through every console section", async () => {
    const user = userEvent.setup();
    const api = await import("../services/adminApi");
    setSession("token", { id: "admin", email: "admin@ttd", fullName: "Amit", roles: ["SUPER_ADMIN"] });
    renderPage(<AdminConsole />);
    expect(await screen.findByText("Today at a glance")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Queries" }));
    expect(await screen.findByText("Call me")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save query" }));
    await user.click(screen.getByRole("button", { name: "Mark resolved" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));

    await user.click(screen.getByRole("button", { name: "Notifications" }));
    expect(await screen.findByDisplayValue("New query")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mark mine read" }));
    await user.selectOptions(screen.getByRole("combobox"), "u1");
    await user.type(screen.getByPlaceholderText("Title"), "Hello");
    await user.type(screen.getByPlaceholderText("Message"), "See you soon");
    await user.click(screen.getByRole("button", { name: "Send" }));
    await user.click(screen.getByRole("button", { name: "Save notification" }));
    await user.click(screen.getByRole("button", { name: "Mark read" }));
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);

    await user.click(screen.getByRole("button", { name: "Bookings" }));
    expect(await screen.findByText(/TTD1/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "CONFIRMED" }));
    await user.click(screen.getByRole("button", { name: "Record ₹1,000" }));
    await user.type(screen.getByPlaceholderText("Amount in rupees"), "2500");
    await user.click(screen.getByRole("button", { name: "Record payment" }));

    await user.click(screen.getByRole("button", { name: "Payments" }));
    expect((await screen.findAllByText("CAPTURED")).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "REFUNDED" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));

    await user.click(screen.getByRole("button", { name: "Trips" }));
    expect(await screen.findByText("Trips and itineraries")).toBeInTheDocument();
    await user.selectOptions(screen.getByDisplayValue("Destination"), "d1");
    await user.type(screen.getByPlaceholderText("Trip title"), "New Hills");
    await user.type(screen.getByPlaceholderText("Summary"), "A short circuit");
    await user.type(screen.getByPlaceholderText("Description"), "Four days in the hills");
    await user.type(screen.getByPlaceholderText("Price in rupees"), "18000");
    await user.click(screen.getByRole("button", { name: "Create trip" }));
    await user.click(screen.getByRole("button", { name: /Kashmir Winter Journey/ }));
    expect(await screen.findByRole("button", { name: "Save trip" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save trip" }));
    await user.type(screen.getByPlaceholderText("Add another day title"), "Return");
    await user.click(screen.getByRole("button", { name: "Save itinerary" }));
    await user.click(screen.getByRole("button", { name: "Save inclusions, exclusions, and photos" }));
    await user.click(screen.getByRole("button", { name: "Save occupancy prices" }));
    await user.click(screen.getByRole("button", { name: "Reset occupancy prices from trip price" }));
    await user.type(document.querySelector('input[name="startDate"]') as HTMLInputElement, "2027-04-10");
    await user.type(document.querySelector('input[name="endDate"]') as HTMLInputElement, "2027-04-13");
    await user.click(screen.getByRole("button", { name: "Add departure" }));
    await user.click(screen.getByRole("button", { name: "Save departure" }));
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    await user.click(screen.getByRole("button", { name: "Delete or archive trip" }));

    await user.click(screen.getByRole("button", { name: "Destinations" }));
    await user.type(screen.getByPlaceholderText("Name"), "Spiti");
    await user.type(screen.getByPlaceholderText("Summary"), "High desert");
    await user.type(screen.getByPlaceholderText("Description"), "A high desert circuit");
    await user.click(screen.getByRole("button", { name: "Create destination" }));
    await user.click(screen.getByRole("button", { name: "Save destination" }));
    await user.click(screen.getByRole("button", { name: "Unpublish" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));

    await user.click(screen.getByRole("button", { name: "Users" }));
    await user.type(screen.getByPlaceholderText("Full name"), "Staff");
    await user.type(screen.getByPlaceholderText("Email"), "staff@example.com");
    await user.type(screen.getByPlaceholderText("Temporary password"), "TravelTest!23");
    await user.click(screen.getByRole("button", { name: "Create user" }));
    await user.click(screen.getByRole("button", { name: "Save user" }));
    await user.click(screen.getByRole("button", { name: "Block" }));
    await user.click(screen.getByRole("button", { name: "Activate" }));
    await user.click(screen.getByRole("button", { name: "Reset password" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));

    await user.click(screen.getByRole("button", { name: "Support" }));
    await user.type(screen.getByPlaceholderText("Subject"), "Need help");
    await user.type(screen.getByPlaceholderText("First note"), "Please call");
    await user.click(screen.getByRole("button", { name: "Create ticket" }));
    await user.click(screen.getByRole("button", { name: "Save ticket" }));
    await user.click(screen.getByRole("button", { name: "Resolve" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));

    await user.click(screen.getByRole("button", { name: "Reviews" }));
    await user.selectOptions(screen.getByDisplayValue("Traveller"), "u1");
    await user.selectOptions(screen.getByDisplayValue("Trip"), "trip-1");
    await user.type(screen.getByPlaceholderText("Review"), "Amazing");
    await user.click(screen.getByRole("button", { name: "Add review" }));
    await user.click(screen.getByRole("button", { name: "Save review" }));
    await user.click(await screen.findByRole("button", { name: "Hide" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));

    await user.click(screen.getByRole("button", { name: "Content" }));
    expect(await screen.findByText("Website content")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("Title"), "New blog");
    await user.type(screen.getByPlaceholderText("Excerpt"), "Short note");
    await user.type(screen.getByPlaceholderText("Body"), "Longer packing note");
    await user.click(screen.getByRole("button", { name: "Save blog" }));
    await user.click(screen.getByRole("button", { name: "Unpublish" }));
    await user.click(screen.getByRole("button", { name: "Publish blog" }));
    await user.type(screen.getByPlaceholderText("Question"), "Can I edit FAQs?");
    await user.type(screen.getByPlaceholderText("Answer"), "Yes from admin.");
    await user.click(screen.getByRole("button", { name: "Add FAQ" }));
    await user.click(screen.getByRole("button", { name: "Save FAQ" }));
    await user.click(screen.getAllByRole("button", { name: "Toggle" })[0]);
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    await user.click(screen.getByRole("button", { name: "Save page" }));
    await user.type(screen.getByPlaceholderText("Author"), "Rohit");
    await user.type(screen.getByPlaceholderText("Quote"), "Great trip");
    await user.click(screen.getByRole("button", { name: "Add testimonial" }));
    await user.click(screen.getByRole("button", { name: "Save testimonial" }));
    await user.click(screen.getAllByRole("button", { name: "Toggle" }).at(-1)!);
    await user.type(screen.getByPlaceholderText("Category name"), "Weekend");
    await user.click(screen.getByRole("button", { name: "Add category" }));
    await user.click(screen.getByRole("button", { name: "Save category" }));
    await user.click(screen.getAllByRole("button", { name: "Remove" })[0]);
    await user.click(screen.getAllByRole("button", { name: "Remove" }).at(-1)!);

    await user.click(screen.getByRole("button", { name: "Coupons" }));
    await user.type(screen.getByPlaceholderText("Code"), "TTD100");
    await user.type(screen.getByPlaceholderText("Rupees off"), "100");
    await user.click(screen.getByRole("button", { name: "Create coupon" }));
    await user.click(screen.getByRole("button", { name: "Save coupon" }));
    await user.click(screen.getByRole("button", { name: "Toggle" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));

    await user.click(screen.getByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("button", { name: "Save settings" }));

    await user.click(screen.getByRole("button", { name: "Audit" }));
    expect(await screen.findByText(/trip.update/)).toBeInTheDocument();
    expect(api.updateAdminEnquiry).toHaveBeenCalled();
    vi.mocked(api.updateAdminEnquiry).mockRejectedValueOnce(new Error("nope"));
    await user.click(screen.getByRole("button", { name: "Queries" }));
    await user.click(await screen.findByRole("button", { name: "Mark resolved" }));
  });

  it("shows empty and error states", async () => {
    const api = await import("../services/adminApi");
    setSession("token", { id: "admin", email: "admin@ttd", fullName: "Amit", roles: ["SUPER_ADMIN"] });
    vi.mocked(api.getAdminDashboard).mockRejectedValueOnce(new Error("down"));
    renderPage(<AdminConsole />);
    expect(await screen.findByText("Could not load the dashboard.")).toBeInTheDocument();

    vi.mocked(api.getAdminEnquiries).mockResolvedValueOnce([]);
    renderPage(<AdminConsole />, "/admin?section=enquiries");
    expect(await screen.findByText("No queries yet.")).toBeInTheDocument();

    vi.mocked(api.getAdminEnquiries).mockRejectedValueOnce(new Error("down"));
    renderPage(<AdminConsole />, "/admin?section=enquiries");
    expect(await screen.findByText("Could not load queries.")).toBeInTheDocument();

    vi.mocked(api.getAdminBookings).mockRejectedValueOnce(new Error("down"));
    renderPage(<AdminConsole />, "/admin?section=bookings");
    expect(await screen.findByText("Could not load bookings.")).toBeInTheDocument();

    vi.mocked(api.getAdminPayments).mockResolvedValueOnce([]);
    renderPage(<AdminConsole />, "/admin?section=payments");
    expect(await screen.findByText("No payments yet.")).toBeInTheDocument();

    vi.mocked(api.getAdminPayments).mockRejectedValueOnce(new Error("down"));
    renderPage(<AdminConsole />, "/admin?section=payments");
    expect(await screen.findByText("Could not load payments.")).toBeInTheDocument();

    vi.mocked(api.getAdminSettings).mockResolvedValueOnce(undefined as never);
    renderPage(<AdminConsole />, "/admin?section=settings");
    expect(await screen.findByText("Could not load settings.")).toBeInTheDocument();

    vi.mocked(api.getAdminAudit).mockResolvedValueOnce([]);
    renderPage(<AdminConsole />, "/admin?section=audit");
    expect(await screen.findByText("No admin actions recorded yet.")).toBeInTheDocument();
  });
});
