import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setSession } from "../lib/auth";
import { AdminConsole } from "../pages/admin/AdminConsole";
import { renderPage, renderRoute } from "./render";

async function acceptDialog(user: ReturnType<typeof userEvent.setup>, label: string) {
  await user.click(await screen.findByRole("button", { name: label }));
}

function destinationCreateForm() {
  return within(screen.getByRole("button", { name: "Save new destination" }).closest("form") as HTMLFormElement);
}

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
  confirmAdminPayment: vi.fn(),
  rejectAdminPayment: vi.fn(),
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
  updateAdminBookingTravellers: vi.fn(),
  getAdminBanners: vi.fn(),
  createAdminBanner: vi.fn(),
  updateAdminBanner: vi.fn(),
  deleteAdminBanner: vi.fn(),
  getAdminSections: vi.fn(),
  createAdminSection: vi.fn(),
  updateAdminSection: vi.fn(),
  deleteAdminSection: vi.fn(),
  getAdminTripTypes: vi.fn(),
  createAdminTripType: vi.fn(),
  updateAdminTripType: vi.fn(),
  deleteAdminTripType: vi.fn(),
  getAdminRefunds: vi.fn(),
  createAdminRefund: vi.fn(),
  updateAdminRefund: vi.fn(),
  deleteAdminRefund: vi.fn(),
  getAdminWishlists: vi.fn(),
  deleteAdminWishlist: vi.fn(),
  getAdminHolds: vi.fn(),
  deleteAdminHold: vi.fn(),
}));

const trip = {
  id: "trip-1",
  destinationId: "d1",
  title: "Kashmir Winter Journey",
  status: "PUBLISHED",
  summary: "Snow",
  description: "A winter trip",
  durationNights: 4,
  durationDays: 5,
  startingPricePaise: 2500000,
  heroImageUrl: "/places/manali.jpg",
  badge: "Bestseller",
  isFeatured: true,
  itinerary: [{ id: "d1", title: "Arrive", description: "Meet in Srinagar", meals: "Dinner", accommodation: "Hotel" }],
  inclusions: [{ label: "Stay" }],
  exclusions: [{ label: "Lunch" }],
  images: [{ url: "/places/manali.jpg" }],
  categories: [{ categoryId: "cat-1" }],
  types: [{ type: { id: "type-1" } }],
  faqs: [{ question: "Pickup?", answer: "Airport" }],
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
        payableNowPaise: 100,
        amountPaidPaise: 0,
        user: { fullName: "Asha", email: "a@b.c", phone: "9876543210" },
        trip: { title: "Kashmir" },
        travellers: [{ fullName: "Asha Rao", phone: "9876543210" }],
        payments: [{ id: "p1", amountPaise: 100, provider: "phonepe", providerPaymentId: "UPI123456", status: "PENDING" }],
        history: [{ toStatus: "PENDING_PAYMENT", note: "Seat held, ₹1 payment pending" }],
        batch: { startDate: "2026-12-26T04:00:00.000Z", endDate: "2026-12-31T04:00:00.000Z", pickupLocation: "Srinagar" },
        occupancy: "Triple",
        travellerCount: 1,
        hold: { expiresAt: "2026-12-26T04:00:00.000Z" },
      },
    ]);
    vi.mocked(api.getAdminPayments).mockResolvedValue([
      { id: "p1", amountPaise: 100000, status: "CAPTURED", createdAt: "2026-12-26T04:00:00.000Z", booking: { user: { fullName: "Asha" }, trip: { title: "Kashmir" } } },
    ]);
    vi.mocked(api.getAdminUsers).mockResolvedValue([
      { id: "u1", fullName: "Asha", email: "a@b.c", status: "ACTIVE", roles: ["SUPER_ADMIN"] },
      { id: "u2", fullName: "Support", email: "help@ttd", status: "ACTIVE", roles: ["SUPPORT_EXECUTIVE"] },
    ]);
    vi.mocked(api.getAdminDestinations).mockResolvedValue([{ id: "d1", name: "Kashmir", slug: "kashmir", scope: "DOMESTIC", region: "North India", summary: "Valley", description: "Valley trip", heroImageUrl: "/places/manali.jpg", images: [{ url: "/places/manali.jpg" }], isPublished: true }]);
    vi.mocked(api.getAdminTrips).mockResolvedValue([{ id: "trip-1", title: "Kashmir Winter Journey", status: "PUBLISHED", badge: "Bestseller" }]);
    vi.mocked(api.getAdminTrip).mockResolvedValue(trip);
    vi.mocked(api.getAdminTickets).mockResolvedValue([{ id: "tk1", subject: "Invoice", status: "OPEN", messages: [{ body: "Need invoice" }] }]);
    vi.mocked(api.getAdminReviews).mockResolvedValue([{ id: "r1", body: "Loved it", isPublished: true, user: { fullName: "Asha" }, trip: { title: "Kashmir" } }]);
    vi.mocked(api.getAdminBlogs).mockResolvedValue([{ id: "bl1", title: "Packing", slug: "packing", excerpt: "Layers", body: "Carry thermals.", isPublished: true }]);
    vi.mocked(api.getAdminFaqs).mockResolvedValue([{ id: "f1", question: "How do I book?", answer: "Reserve with advance.", isPublished: true }]);
    vi.mocked(api.getAdminPages).mockResolvedValue([{ key: "terms", title: "Terms", body: "Advance first." }]);
    vi.mocked(api.getAdminTestimonials).mockResolvedValue([{ id: "tm1", authorName: "Asha", quote: "Great trip", tripName: "Kashmir", isPublished: true }]);
    vi.mocked(api.getAdminNewsletter).mockResolvedValue([{ id: "s1", email: "news@example.com" }]);
    vi.mocked(api.getAdminCategories).mockResolvedValue([{ id: "cat-1", name: "Backpacking", slug: "backpacking" }]);
    vi.mocked(api.getAdminUploads).mockResolvedValue([{ id: "up-1", url: "/uploads/demo.jpg" }]);
    vi.mocked(api.getAdminBanners).mockResolvedValue([{ id: "ban-1", title: "Winter offer", subtitle: "Snow", imageUrl: "/places/manali.jpg", isEnabled: true, sortOrder: 0 }]);
    vi.mocked(api.getAdminSections).mockResolvedValue([{ id: "sec-1", key: "why-us", title: "Why us", payload: { body: "Small groups" }, isEnabled: true, sortOrder: 0 }]);
    vi.mocked(api.getAdminTripTypes).mockResolvedValue([{ id: "type-1", name: "Trek", slug: "trek" }]);
    vi.mocked(api.getAdminRefunds).mockResolvedValue([{ id: "rf-1", amountPaise: 100000, status: "PENDING", reason: "Guest asked", booking: { bookingNumber: "TTD1" } }]);
    vi.mocked(api.getAdminWishlists).mockResolvedValue([{ userId: "u1", tripId: "trip-1", user: { fullName: "Asha" }, trip: { title: "Kashmir Winter Journey" } }]);
    vi.mocked(api.getAdminHolds).mockResolvedValue([{ id: "hold-1", seats: 2, expiresAt: "2026-12-26T04:00:00.000Z", booking: { bookingNumber: "TTD1" } }]);
    vi.mocked(api.getAdminCoupons).mockResolvedValue([{ id: "c1", code: "TTD500", isActive: true, amountOffPaise: 50000 }]);
    vi.mocked(api.getAdminSettings).mockResolvedValue({
      brandName: "The Travel Diaries",
      ownerName: "Amit Kumar",
      phone: "9103369258",
      whatsapp: "9103369258",
      email: "workwiththetraveldiaries@gmail.com",
      defaultAdvancePaise: "100",
      upiId: "owner@upi",
      tagline: "Every Journey Has a Story. Let's Create Yours.",
    });
    vi.mocked(api.getAdminAudit).mockResolvedValue([{ id: "a1", action: "trip.update", entityType: "Trip", actor: { email: "admin@ttd" } }]);
    const auth = await import("../services/api");
    vi.mocked(auth.getMe).mockResolvedValue({ id: "admin", email: "admin@ttd", fullName: "Amit", roles: ["SUPER_ADMIN"] });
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
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getByRole("button", { name: "Close menu" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /New queries/ }));
    expect(await screen.findByText("Call me")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Queries" }));
    expect(await screen.findByText("Call me")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("Example: Asha or Manali"), "Asha");
    await user.click(screen.getByRole("button", { name: "Save query" }));
    await user.click(screen.getByRole("button", { name: "Mark resolved" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await acceptDialog(user, "Yes, delete");

    await user.click(screen.getByRole("button", { name: "Notifications" }));
    expect(await screen.findByDisplayValue("New query")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mark mine read" }));
    await user.selectOptions(screen.getByRole("combobox"), "u1");
    await user.type(screen.getAllByPlaceholderText("Example: Your Kashmir trip is confirmed")[0], "Hello");
    await user.type(screen.getAllByPlaceholderText("Example: Please pay the advance to lock your seats.")[0], "See you soon");
    await user.click(screen.getByRole("button", { name: "Send" }));
    await user.click(screen.getByRole("button", { name: "Save notification" }));
    await user.click(screen.getByRole("button", { name: "Mark read" }));
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    await acceptDialog(user, "Yes, delete");

    await user.click(screen.getByRole("button", { name: "Bookings" }));
    expect((await screen.findAllByText(/TTD1/)).length).toBeGreaterThan(0);
    expect(screen.getByText(/Asha Rao · 9876543210/)).toBeInTheDocument();
    expect(screen.getByText(/UPI123456/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Yes, received" }));
    await acceptDialog(user, "Yes, I received it");
    await user.click(screen.getByRole("button", { name: "Not received" }));
    await acceptDialog(user, "Yes, mark not received");
    expect(screen.getByText(/UPI123456/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Payments" }));
    await user.click(screen.getByRole("tab", { name: "All" }));
    expect((await screen.findAllByText("Received")).length).toBeGreaterThan(0);
    expect(screen.getByText("Payment details cannot be changed.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Trips" }));
    expect(await screen.findByText("Add a trip in 4 short steps. Open a card to edit the plan, prices, dates, or delete it.")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("Example: Kashmir"), "Winter");
    await user.clear(screen.getByPlaceholderText("Example: Kashmir"));
    await user.click(screen.getByRole("button", { name: "Add a new trip" }));
    await user.selectOptions(screen.getByDisplayValue("Choose a destination"), "d1");
    await user.selectOptions(screen.getByDisplayValue("Kashmir"), "other");
    await user.type(screen.getByPlaceholderText("Example: Spiti Valley"), "Spiti Valley");
    await user.selectOptions(screen.getByDisplayValue("Other"), "d1");
    await user.selectOptions(screen.getByDisplayValue("No badge"), "Bestseller");
    await user.selectOptions(screen.getByDisplayValue("Bestseller"), "other");
    await user.type(screen.getByPlaceholderText("Example: Snow special"), "Snow special");
    await user.selectOptions(screen.getByDisplayValue("Other"), "New");
    await user.type(screen.getByPlaceholderText("Example: Kashmir Winter Journey"), "New Hills");
    await user.type(screen.getByPlaceholderText("Example: 5 nights of snow, houseboats and Gulmarg"), "A short circuit");
    await user.type(screen.getByPlaceholderText("Example: Arrive in Srinagar, stay on a houseboat, then visit Gulmarg."), "Four days in the hills");
    await user.type(screen.getByPlaceholderText("Example: 4"), "3");
    await user.type(screen.getByPlaceholderText("Example: 5"), "4");
    await user.type(screen.getByPlaceholderText("Example: 18999"), "18000");
    await user.click(screen.getByRole("button", { name: "Save new trip" }));
    await user.click(screen.getByRole("button", { name: /Kashmir Winter Journey/ }));
    expect(await screen.findByRole("button", { name: "Save trip" })).toBeInTheDocument();
    await user.selectOptions(screen.getByDisplayValue("Bestseller"), "other");
    await user.type(screen.getByPlaceholderText("Example: Snow special"), "Captain pick");
    await user.click(screen.getByRole("button", { name: "Save trip" }));
    await user.click(screen.getByRole("tab", { name: "Plan" }));
    await user.type(screen.getByPlaceholderText("Example: Return to Srinagar"), "Return");
    await user.click(screen.getByRole("button", { name: "Save itinerary" }));
    await user.click(screen.getByRole("button", { name: "Save inclusions, exclusions, and photos" }));
    await user.click(screen.getByRole("tab", { name: "Prices" }));
    await user.click(screen.getByRole("button", { name: "Save occupancy prices" }));
    await user.click(screen.getByRole("button", { name: "Reset occupancy prices from trip price" }));
    await user.click(screen.getByRole("tab", { name: "Dates" }));
    await user.type(document.querySelector('input[name="startDate"]') as HTMLInputElement, "2027-04-10");
    await user.type(document.querySelector('input[name="endDate"]') as HTMLInputElement, "2027-04-13");
    const departureForm = screen.getByRole("button", { name: "Add departure" }).closest("form") as HTMLFormElement;
    await user.type(departureForm.querySelector('input[name="pickupLocation"]') as HTMLInputElement, "Srinagar");
    await user.type(departureForm.querySelector('input[name="capacity"]') as HTMLInputElement, "16");
    await user.click(screen.getByRole("button", { name: "Add departure" }));
    await user.click(screen.getByRole("button", { name: "Save departure" }));
    await user.click(screen.getByRole("button", { name: "Open" }));
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    await acceptDialog(user, "Yes, delete");
    await user.click(screen.getByRole("tab", { name: "Details" }));
    await user.click(screen.getByRole("button", { name: "Delete trip" }));
    await acceptDialog(user, "Yes, delete");

    await user.click(screen.getByRole("button", { name: "Destinations" }));
    await user.click(screen.getByRole("button", { name: "Add a new destination" }));
    const createDestination = destinationCreateForm();
    await user.type(createDestination.getByPlaceholderText("Example: Manali"), "Spiti");
    await user.click(createDestination.getByRole("checkbox", { name: "North India" }));
    vi.mocked(api.uploadAdminImage).mockResolvedValue({ url: "/uploads/spiti.jpg", id: "up-spiti" });
    await user.upload(createDestination.getByLabelText("Upload photos"), new File(["photo"], "spiti.jpg", { type: "image/jpeg" }));
    expect(await createDestination.findByText("spiti.jpg")).toBeInTheDocument();
    expect(await createDestination.findByRole("button", { name: "Delete photo" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save new destination" }));
    expect(screen.queryByRole("button", { name: "Save destination" })).not.toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "Edit Kashmir" }));
    await user.click(screen.getAllByRole("button", { name: "Delete photo" }).at(-1)!);
    vi.mocked(api.uploadAdminImage).mockResolvedValue({ url: "/uploads/kasol.jpg", id: "up-kasol" });
    await user.upload(screen.getAllByLabelText("Upload photos").at(-1)!, new File(["photo"], "kasol.jpg", { type: "image/jpeg" }));
    expect(await screen.findByText("kasol.jpg")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Delete photo" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save destination" }));
    await user.click(screen.getByRole("button", { name: "Hide from website" }));
    await user.click(screen.getByRole("button", { name: "Delete Kashmir" }));
    expect(await screen.findByText(/All trips for this place will also be deleted/)).toBeInTheDocument();
    await acceptDialog(user, "Yes, delete");

    await user.click(screen.getByRole("button", { name: "Users" }));
    await user.type(screen.getAllByPlaceholderText("Example: Asha Rao")[0], "Staff");
    await user.type(screen.getByPlaceholderText("Example: asha@email.com"), "staff@example.com");
    await user.type(screen.getByPlaceholderText("Example: Welcome@123"), "TravelTest!23");
    await user.click(screen.getByRole("button", { name: "Create user" }));
    await user.click(screen.getByRole("button", { name: "Save user" }));
    await user.click(screen.getByRole("button", { name: "Block" }));
    await user.click(screen.getByRole("button", { name: "Activate" }));
    await user.click(screen.getByRole("button", { name: "Reset password" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await acceptDialog(user, "Yes, delete");
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await acceptDialog(user, "Yes, delete");

    await user.click(screen.getByRole("button", { name: "Support" }));
    await user.type(screen.getByPlaceholderText("Example: Need invoice for Kashmir trip"), "Need help");
    await user.type(screen.getByPlaceholderText("Example: Please call the traveller today"), "Please call");
    await user.click(screen.getByRole("button", { name: "Create ticket" }));
    await user.click(screen.getByRole("button", { name: "Save ticket" }));
    await user.click(screen.getByRole("button", { name: "Resolve" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await acceptDialog(user, "Yes, delete");

    await user.click(screen.getByRole("button", { name: "Reviews" }));
    await user.selectOptions(screen.getByDisplayValue("Traveller"), "u1");
    await user.selectOptions(screen.getByDisplayValue("Trip"), "trip-1");
    await user.type(screen.getAllByPlaceholderText("Example: The trip captain was excellent")[0], "Amazing");
    await user.click(screen.getByRole("button", { name: "Add review" }));
    await user.click(screen.getByRole("button", { name: "Save review" }));
    await user.click(await screen.findByRole("button", { name: "Hide" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await acceptDialog(user, "Yes, delete");

    await user.click(screen.getByRole("button", { name: "Content" }));
    expect(await screen.findByText("Website content")).toBeInTheDocument();
    await user.type(screen.getAllByPlaceholderText("Example: What to pack for Kashmir")[0], "New blog");
    await user.type(screen.getAllByPlaceholderText("Example: Warm layers, shoes and ID proof")[0], "Short note");
    await user.type(screen.getAllByPlaceholderText("Example: Carry a jacket, gloves and a power bank.")[0], "Longer packing note");
    await user.click(screen.getByRole("button", { name: "Save blog" }));
    await user.click(screen.getByRole("button", { name: "Hide from website" }));
    await user.click(screen.getByRole("button", { name: "Publish blog" }));
    await user.click(screen.getByRole("tab", { name: "FAQs" }));
    await user.type(screen.getAllByPlaceholderText("Example: How do I book a trip?")[0], "Can I edit FAQs?");
    await user.type(screen.getAllByPlaceholderText("Example: Choose a date and pay the advance.")[0], "Yes from admin.");
    await user.click(screen.getByRole("button", { name: "Add FAQ" }));
    await user.click(screen.getByRole("button", { name: "Save FAQ" }));
    await user.click(screen.getAllByRole("button", { name: "Hide from website" })[0]);
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    await acceptDialog(user, "Yes, delete");
    await user.click(screen.getByRole("tab", { name: "Pages" }));
    await user.click(screen.getByRole("button", { name: "Save page" }));
    await user.click(screen.getByRole("tab", { name: "Stories" }));
    await user.type(screen.getAllByPlaceholderText("Example: Rohit Sharma")[0], "Rohit");
    await user.type(screen.getAllByPlaceholderText("Example: The houseboat stay was perfect.")[0], "Great trip");
    await user.click(screen.getByRole("button", { name: "Add testimonial" }));
    await user.click(screen.getByRole("button", { name: "Save testimonial" }));
    await user.click(screen.getAllByRole("button", { name: "Hide from website" }).at(-1)!);
    await user.click(screen.getByRole("tab", { name: "Categories" }));
    await user.type(screen.getAllByPlaceholderText("Example: Backpacking")[0], "Weekend");
    await user.click(screen.getByRole("button", { name: "Add category" }));
    await user.click(screen.getByRole("button", { name: "Save category" }));
    await user.click(screen.getByRole("tab", { name: "Trip types" }));
    await user.type(screen.getAllByPlaceholderText("Example: Weekend trek")[0], "Weekend trek");
    await user.click(screen.getByRole("button", { name: "Add trip type" }));
    await user.click(screen.getByRole("button", { name: "Save trip type" }));
    await user.click(screen.getByRole("tab", { name: "Banners" }));
    await user.type(screen.getAllByPlaceholderText("Example: Winter trips are open")[0], "Snow sale");
    await user.type(screen.getAllByPlaceholderText("Example: /places/manali.jpg")[0], "/places/manali.jpg");
    await user.click(screen.getByRole("button", { name: "Add banner" }));
    await user.click(screen.getByRole("button", { name: "Save banner" }));
    await user.click(screen.getByRole("button", { name: "Hide from website" }));
    await user.click(screen.getByRole("tab", { name: "Homepage" }));
    await user.type(screen.getAllByPlaceholderText("Example: why-us")[0], "why-us");
    await user.type(screen.getAllByPlaceholderText("Example: Why travel with us")[0], "Why us");
    await user.type(screen.getAllByPlaceholderText("Example: Small groups, local captains and clear prices.")[0], "Small groups");
    await user.click(screen.getByRole("button", { name: "Add homepage section" }));
    await user.click(screen.getByRole("button", { name: "Save homepage section" }));
    await user.click(screen.getByRole("tab", { name: "Photos" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await acceptDialog(user, "Yes, delete");
    await user.click(screen.getByRole("tab", { name: "Newsletter" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await acceptDialog(user, "Yes, delete");

    await user.click(screen.getByRole("button", { name: "Coupons" }));
    await user.type(screen.getAllByPlaceholderText("Example: WINTER500")[0], "TTD100");
    await user.type(screen.getAllByPlaceholderText("Example: 500")[0], "100");
    await user.click(screen.getByRole("button", { name: "Create coupon" }));
    await user.click(screen.getByRole("button", { name: "Save coupon" }));
    await user.click(screen.getByRole("button", { name: "Pause" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await acceptDialog(user, "Yes, delete");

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
    const user = userEvent.setup();
    const api = await import("../services/adminApi");
    setSession("token", { id: "admin", email: "admin@ttd", fullName: "Amit", roles: ["SUPER_ADMIN"] });
    vi.mocked(api.getAdminDashboard).mockRejectedValueOnce(new Error("down"));
    renderPage(<AdminConsole />);
    expect(await screen.findByText("Could not load the dashboard.")).toBeInTheDocument();

    vi.mocked(api.getAdminDashboard).mockResolvedValueOnce({
      newEnquiries: 0,
      bookings: 0,
      payments: 0,
      users: 1,
      trips: 0,
      unreadNotifications: 0,
      capturedPaise: 0,
    });
    renderPage(<AdminConsole />);
    expect(await screen.findByText("Add your first destination and trip")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add a destination" }));
    expect(await screen.findByRole("button", { name: "Add a new destination" })).toBeInTheDocument();

    vi.mocked(api.getAdminEnquiries).mockResolvedValueOnce([]);
    renderPage(<AdminConsole />, "/admin?section=enquiries");
    expect(await screen.findByText("No queries yet.")).toBeInTheDocument();

    vi.mocked(api.getAdminEnquiries).mockRejectedValueOnce(new Error("down"));
    renderPage(<AdminConsole />, "/admin?section=enquiries");
    expect(await screen.findByText("Could not load queries.")).toBeInTheDocument();

    vi.mocked(api.getAdminBookings).mockRejectedValueOnce(new Error("down"));
    renderPage(<AdminConsole />, "/admin?section=bookings");
    expect(await screen.findByText("Could not load bookings.")).toBeInTheDocument();

    vi.mocked(api.getAdminBookings).mockResolvedValueOnce([]);
    renderPage(<AdminConsole />, "/admin?section=bookings");
    expect(await screen.findByText("No bookings in this list.")).toBeInTheDocument();

    vi.mocked(api.getAdminPayments).mockResolvedValueOnce([]);
    renderPage(<AdminConsole />, "/admin?section=payments");
    expect(await screen.findByText("No payments are waiting for confirmation.")).toBeInTheDocument();

    vi.mocked(api.getAdminPayments).mockRejectedValueOnce(new Error("down"));
    renderPage(<AdminConsole />, "/admin?section=payments");
    expect(await screen.findByText("Could not load payments.")).toBeInTheDocument();

    vi.mocked(api.getAdminPayments).mockResolvedValue([
      {
        id: "p-wait",
        amountPaise: 100,
        status: "PENDING",
        providerPaymentId: "UPIWAIT1",
        createdAt: "2026-12-26T04:00:00.000Z",
        booking: { bookingNumber: "TTD1", status: "PENDING_PAYMENT", user: { fullName: "Asha", phone: "9876543210" }, trip: { title: "Kashmir" }, travellers: [{ fullName: "Asha Rao" }] },
      },
    ]);
    renderPage(<AdminConsole />, "/admin?section=payments");
    expect(await screen.findByRole("button", { name: "Yes, received" })).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Yes, received" }));
    await userEvent.setup().click(await screen.findByRole("button", { name: "Go back" }));
    expect(api.confirmAdminPayment).not.toHaveBeenCalled();
    await userEvent.setup().click(screen.getByRole("button", { name: "Yes, received" }));
    await userEvent.setup().click(await screen.findByRole("button", { name: "Yes, I received it" }));
    expect(api.confirmAdminPayment).toHaveBeenCalled();
    await userEvent.setup().click(screen.getByRole("button", { name: "Not received" }));
    await userEvent.setup().click(await screen.findByRole("button", { name: "Yes, mark not received" }));
    expect(api.rejectAdminPayment).toHaveBeenCalled();

    vi.mocked(api.getAdminPayments).mockResolvedValue([
      {
        id: "p-closed",
        amountPaise: 100,
        status: "PENDING",
        providerPaymentId: "UPICLOSED",
        booking: { bookingNumber: "TTD9", status: "CANCELLED", user: { fullName: "Kabir" }, trip: { title: "Manali" } },
      },
    ]);
    renderPage(<AdminConsole />, "/admin?section=payments");
    expect(await screen.findByText("UPICLOSED", { exact: false })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Yes, received" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Not received" })).toBeInTheDocument();

    vi.mocked(api.getAdminSettings).mockResolvedValueOnce(undefined as never);
    renderPage(<AdminConsole />, "/admin?section=settings");
    expect(await screen.findByText("Could not load settings.")).toBeInTheDocument();

    vi.mocked(api.getAdminAudit).mockResolvedValueOnce([]);
    renderPage(<AdminConsole />, "/admin?section=audit");
    expect(await screen.findByText("No admin actions recorded yet.")).toBeInTheDocument();
  });

  it("keeps trip and destination create simple and handles edge cases", async () => {
    const user = userEvent.setup();
    const api = await import("../services/adminApi");
    setSession("token", { id: "admin", email: "admin@ttd", fullName: "Amit", roles: ["SUPER_ADMIN"] });

    renderPage(<AdminConsole />, "/admin?section=trips");
    expect(await screen.findByRole("button", { name: "Add a new trip" })).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("Example: Kashmir"), "zzzz");
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(await screen.findByText("No trips match that search. Try the trip name, for example Kashmir.")).toBeInTheDocument();
    await user.clear(screen.getByPlaceholderText("Example: Kashmir"));
    await user.click(screen.getByRole("button", { name: "Add a new trip" }));
    await user.selectOptions(screen.getByDisplayValue("Choose a destination"), "d1");
    await user.type(screen.getByPlaceholderText("Example: Kashmir Winter Journey"), "New Hills");
    await user.type(screen.getByPlaceholderText("Example: 5 nights of snow, houseboats and Gulmarg"), "A short circuit");
    await user.type(screen.getByPlaceholderText("Example: Arrive in Srinagar, stay on a houseboat, then visit Gulmarg."), "A winter trip");
    await user.type(screen.getByPlaceholderText("Example: 4"), "5");
    await user.type(screen.getByPlaceholderText("Example: 5"), "3");
    await user.type(screen.getByPlaceholderText("Example: 18999"), "18000");
    await user.click(screen.getByRole("button", { name: "Save new trip" }));
    expect(await screen.findByText("Days should be the same as nights, or one more. Example: 4 nights and 5 days")).toBeInTheDocument();
    await user.clear(screen.getByPlaceholderText("Example: 5"));
    await user.type(screen.getByPlaceholderText("Example: 5"), "6");
    await user.type(screen.getByPlaceholderText("Example: 21999"), "1000");
    await user.click(screen.getByRole("button", { name: "Save new trip" }));
    expect(await screen.findByText("Old price should be higher than the selling price. Example: 21999")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Kashmir Winter Journey/ }));
    expect(await screen.findByRole("button", { name: "Save trip" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "More options" }));
    expect(screen.getByPlaceholderText("Example: kashmir-winter-journey")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Delete trip" }));
    await acceptDialog(user, "Keep it");
    expect(api.deleteAdminTrip).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: /Kashmir Winter Journey/ }));

    renderPage(<AdminConsole />, "/admin?section=destinations");
    expect(await screen.findByRole("button", { name: "Add a new destination" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add a new destination" }));
    const duplicateDestination = destinationCreateForm();
    await user.type(duplicateDestination.getByPlaceholderText("Example: Manali"), "Kashmir");
    await user.click(duplicateDestination.getByRole("checkbox", { name: "North India" }));
    await user.click(screen.getByRole("button", { name: "Save new destination" }));
    expect(await screen.findByText("Kashmir is already added. Tap the pencil to edit it.")).toBeInTheDocument();
    expect(screen.getByText("Summary")).toBeInTheDocument();
    expect(screen.queryByText("Short summary")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Example: Snow peaks, cafes and river walks")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete Kashmir" }));
    await acceptDialog(user, "Keep it");
    expect(api.deleteAdminDestination).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Edit Kashmir" }));
    expect(screen.getByRole("button", { name: "Save destination" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save destination" }).querySelector("svg")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close Kashmir" }));
    expect(screen.queryByRole("button", { name: "Save destination" })).not.toBeInTheDocument();

    vi.mocked(api.getAdminTrips).mockResolvedValueOnce([]);
    renderPage(<AdminConsole />, "/admin?section=trips");
    expect(await screen.findByText("No trips yet. Tap Add a new trip and fill the 4 steps.")).toBeInTheDocument();
    vi.mocked(api.getAdminDestinations).mockResolvedValueOnce([]);
    renderPage(<AdminConsole />, "/admin?section=destinations");
    expect(await screen.findByText("No destinations yet. Tap Add a new destination and type a place name.")).toBeInTheDocument();
  });

  it("covers remaining Super Admin simple-flow edge cases", async () => {
    const user = userEvent.setup();
    const api = await import("../services/adminApi");
    setSession("token", { id: "admin", email: "admin@ttd", fullName: "Amit", roles: ["SUPER_ADMIN"] });

    renderPage(<AdminConsole />);
    expect(await screen.findByText("Today at a glance")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Add a trip/ }));
    expect(await screen.findByRole("button", { name: "Add a new trip" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add a new trip" }));
    await user.selectOptions(screen.getByDisplayValue("Choose a destination"), "other");
    await user.type(screen.getByPlaceholderText("Example: Spiti Valley"), "S");
    await user.type(screen.getByPlaceholderText("Example: Kashmir Winter Journey"), "Hi");
    await user.type(screen.getByPlaceholderText("Example: 5 nights of snow, houseboats and Gulmarg"), "Snow trip");
    await user.type(screen.getByPlaceholderText("Example: Arrive in Srinagar, stay on a houseboat, then visit Gulmarg."), "A winter trip");
    await user.type(screen.getByPlaceholderText("Example: 4"), "4");
    await user.type(screen.getByPlaceholderText("Example: 5"), "5");
    await user.type(screen.getByPlaceholderText("Example: 18999"), "18000");
    await user.click(screen.getByRole("button", { name: "Save new trip" }));
    expect(await screen.findByText("Trip title needs at least 3 letters. Example: Kashmir Winter Journey")).toBeInTheDocument();
    await user.clear(screen.getByPlaceholderText("Example: Kashmir Winter Journey"));
    await user.type(screen.getByPlaceholderText("Example: Kashmir Winter Journey"), "Spiti Escape");
    await user.clear(screen.getByPlaceholderText("Example: 5 nights of snow, houseboats and Gulmarg"));
    await user.type(screen.getByPlaceholderText("Example: 5 nights of snow, houseboats and Gulmarg"), "Go");
    await user.click(screen.getByRole("button", { name: "Save new trip" }));
    expect(await screen.findByText("Short summary needs at least 4 letters. Example: 5 nights of snow and houseboats")).toBeInTheDocument();
    await user.clear(screen.getByPlaceholderText("Example: 5 nights of snow, houseboats and Gulmarg"));
    await user.type(screen.getByPlaceholderText("Example: 5 nights of snow, houseboats and Gulmarg"), "Snow trip");
    await user.clear(screen.getByPlaceholderText("Example: Arrive in Srinagar, stay on a houseboat, then visit Gulmarg."));
    await user.type(screen.getByPlaceholderText("Example: Arrive in Srinagar, stay on a houseboat, then visit Gulmarg."), "Go");
    await user.click(screen.getByRole("button", { name: "Save new trip" }));
    expect(await screen.findByText("Full description needs at least 4 letters.")).toBeInTheDocument();
    await user.clear(screen.getByPlaceholderText("Example: Arrive in Srinagar, stay on a houseboat, then visit Gulmarg."));
    await user.type(screen.getByPlaceholderText("Example: Arrive in Srinagar, stay on a houseboat, then visit Gulmarg."), "A winter trip");
    await user.click(screen.getByRole("button", { name: "Save new trip" }));
    expect(await screen.findByText("Type a destination name. Example: Spiti Valley")).toBeInTheDocument();
    await user.selectOptions(screen.getByDisplayValue("Other"), "d1");

    vi.mocked(api.getAdminDestinations).mockResolvedValue([
      { id: "d1", name: "Kashmir", slug: "kashmir", scope: "DOMESTIC", region: "North India", summary: "Valley", description: "Valley trip", heroImageUrl: "/places/manali.jpg", isPublished: false },
      { id: "d2", name: "Manali", slug: "manali", scope: "DOMESTIC", region: "North India", summary: "Hills", description: "Hill trip", bestTimeToVisit: "March to June", heroImageUrl: "/places/manali.jpg", images: [{ url: "/places/manali.jpg" }, { url: "/places/kasol.jpg" }], isPublished: true },
    ]);
    renderPage(<AdminConsole />, "/admin?section=destinations");
    expect(await screen.findByRole("button", { name: "Edit Manali" })).toBeInTheDocument();
    expect(document.querySelector(".admin-destination-grid")).toBeInTheDocument();
    expect(document.querySelectorAll(".admin-playing-card").length).toBe(2);
    expect(screen.getByText("Best time: March to June")).toBeInTheDocument();
    expect(screen.queryByText("Best time: December to March")).not.toBeInTheDocument();
    expect(document.querySelector(".admin-destination-toolbar")?.querySelector(".admin-destination-add")).toBeInTheDocument();
    expect(document.querySelector(".admin-destination-add svg")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Search" })).not.toBeInTheDocument();
    expect(document.querySelector(".admin-playing-card.is-hidden-card")).toBeInTheDocument();
    expect(document.querySelector(".admin-playing-card .photo-carousel")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show Kashmir on website" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide Manali from website" })).toBeInTheDocument();
    expect(screen.queryByText("Live on website")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hide Manali from website" }));
    expect(api.updateAdminDestination).toHaveBeenCalledWith("d2", { isPublished: false });
    await user.click(screen.getByRole("button", { name: "Edit Manali" }));
    expect(await screen.findByDisplayValue("Manali")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Example: search Manali")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Filter" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add a new destination" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Kashmir" })).not.toBeInTheDocument();
    expect(document.querySelectorAll(".admin-playing-card").length).toBe(1);
    await user.click(screen.getByRole("button", { name: "Close Manali" }));
    expect(screen.getByRole("button", { name: "Edit Kashmir" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Example: search Manali")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Filter" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add a new destination" })).toBeInTheDocument();
    await user.click(screen.getByPlaceholderText("Example: search Manali"));
    expect(document.querySelector(".admin-search-wrap svg")).not.toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("Example: search Manali"), "Mana");
    expect(screen.getByRole("button", { name: "Edit Manali" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Kashmir" })).not.toBeInTheDocument();
    await user.clear(screen.getByPlaceholderText("Example: search Manali"));
    await user.type(screen.getByPlaceholderText("Example: search Manali"), "zzzz");
    expect(await screen.findByText("No destination found with this name.")).toBeInTheDocument();
    await user.clear(screen.getByPlaceholderText("Example: search Manali"));
    await user.click(screen.getByRole("button", { name: "Filter" }));
    await user.click(screen.getByRole("menuitem", { name: "Hidden" }));
    expect(screen.getByText("Applied: Hidden")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit Kashmir" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Manali" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Filter" }));
    await user.click(screen.getByRole("menuitem", { name: "South India" }));
    expect(await screen.findByText("No destination found for this filter.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Filter" }));
    await user.click(screen.getByRole("menuitem", { name: "All destinations" }));
    expect(screen.queryByText("Applied: Hidden")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit Manali" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Filter" }));
    await user.click(screen.getByRole("menuitem", { name: "Live on website" }));
    expect(screen.getByText("Applied: Live on website")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filter" }));
    expect(screen.queryByText("Applied: Live on website")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Filter" }));
    await user.click(document.body);
    await user.click(screen.getByRole("button", { name: "Add a new destination" }));
    expect(screen.queryByPlaceholderText("Example: search Manali")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add a new destination" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByPlaceholderText("Example: search Manali")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add a new destination" }));
    const shortDestination = destinationCreateForm();
    await user.type(shortDestination.getByPlaceholderText("Example: Manali"), "A");
    await user.click(shortDestination.getByRole("checkbox", { name: "North India" }));
    await user.click(screen.getByRole("button", { name: "Save new destination" }));
    expect(await screen.findByText("Please type a destination name with at least 2 letters. Example: Manali")).toBeInTheDocument();
    await user.clear(shortDestination.getByPlaceholderText("Example: Manali"));
    await user.type(shortDestination.getByPlaceholderText("Example: Manali"), "Spiti");
    await user.click(shortDestination.getByRole("checkbox", { name: "India" }));
    await user.click(screen.getByRole("button", { name: "Save new destination" }));
    expect(await screen.findByText("Please keep India selected. International destinations are not available yet.")).toBeInTheDocument();
    await user.click(shortDestination.getByRole("checkbox", { name: "India" }));
    await user.click(shortDestination.getByRole("checkbox", { name: "North India" }));
    await user.click(screen.getByRole("button", { name: "Save new destination" }));
    expect(await screen.findByText("Please choose North India, South India, or North East.")).toBeInTheDocument();
    await user.click(shortDestination.getByRole("checkbox", { name: "South India" }));
    await user.click(screen.getByRole("button", { name: "Save new destination" }));
    expect(await screen.findByText("Please upload at least one destination photo.")).toBeInTheDocument();
    await user.click(shortDestination.getByRole("checkbox", { name: "North India" }));
    await user.click(shortDestination.getByRole("checkbox", { name: "South India" }));
    expect(shortDestination.getByRole("checkbox", { name: "North India" })).not.toBeChecked();
    expect(shortDestination.getByRole("checkbox", { name: "South India" })).toBeChecked();

    renderPage(<AdminConsole />, "/admin?section=content");
    expect(await screen.findByText("Website content")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await acceptDialog(user, "Yes, delete");
    expect(api.deleteAdminBlog).toHaveBeenCalled();
    await user.click(screen.getByRole("tab", { name: "Homepage" }));
    await user.click(await screen.findByRole("button", { name: "Hide from website" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await acceptDialog(user, "Yes, delete");
    expect(api.deleteAdminSection).toHaveBeenCalled();

    renderRoute("/admin", <AdminConsole />, "/admin");
    expect(await screen.findByText("Today at a glance")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Log out" }));
    expect(await screen.findByText("Login screen")).toBeInTheDocument();
  });

  it("opens and closes Super Admin cards across the console", async () => {
    const user = userEvent.setup();
    setSession("token", { id: "admin", email: "admin@ttd", fullName: "Amit", roles: ["SUPER_ADMIN"] });
    renderPage(<AdminConsole />);
    expect(await screen.findByText("Today at a glance")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Answer queries/ }));
    expect(await screen.findByText("Call me")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Dashboard" }));
    await user.click(await screen.findByRole("button", { name: "Check payments" }));
    expect(await screen.findByText("Every payment is listed here. Confirm only after you see the money. Payment details cannot be edited.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Dashboard" }));
    await user.click(await screen.findByRole("button", { name: /See bookings/ }));
    expect((await screen.findAllByText(/TTD1/)).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Dashboard" }));
    await user.click(await screen.findByRole("button", { name: /Edit website/ }));
    expect(await screen.findByText("Website content")).toBeInTheDocument();

    for (const section of ["enquiries", "notifications", "users", "tickets", "reviews", "coupons"] as const) {
      renderPage(<AdminConsole />, `/admin?section=${section}`);
      expect(await screen.findByRole("button", { name: /Close/ })).toBeInTheDocument();
      await user.click(screen.getAllByRole("button", { name: /Close/ })[0]);
      await user.click(screen.getAllByRole("button", { name: /Edit/ })[0]);
    }

    renderPage(<AdminConsole />, "/admin?section=users");
    expect(await screen.findByRole("button", { name: /help@ttd/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /help@ttd/ }));
    expect((await screen.findAllByText(/Support executive/)).length).toBeGreaterThan(0);

    renderPage(<AdminConsole />, "/admin?section=content");
    expect(await screen.findByRole("button", { name: "Save blog" })).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: /Close/ })[0]);
    await user.click(screen.getAllByRole("button", { name: /Edit/ })[0]);
    for (const tab of ["FAQs", "Pages", "Stories", "Categories", "Trip types", "Banners", "Homepage"]) {
      await user.click(screen.getByRole("tab", { name: tab }));
      expect(await screen.findByRole("button", { name: /Close/ })).toBeInTheDocument();
      await user.click(screen.getAllByRole("button", { name: /Close/ })[0]);
      await user.click(screen.getAllByRole("button", { name: /Edit/ })[0]);
    }
    await user.click(screen.getByRole("tab", { name: "FAQs" }));
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    await acceptDialog(user, "Yes, delete");
    await user.click(screen.getByRole("tab", { name: "Stories" }));
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    await acceptDialog(user, "Yes, delete");
    await user.click(screen.getByRole("tab", { name: "Categories" }));
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    await acceptDialog(user, "Yes, delete");
    await user.click(screen.getByRole("tab", { name: "Trip types" }));
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    await acceptDialog(user, "Yes, delete");
    await user.click(screen.getByRole("tab", { name: "Banners" }));
    await user.click(await screen.findByRole("button", { name: "Delete" }));
    await acceptDialog(user, "Yes, delete");

    renderPage(<AdminConsole />, "/admin?section=trips");
    await user.click(await screen.findByRole("button", { name: "Add a new trip" }));
    await user.selectOptions(screen.getByDisplayValue("Choose a destination"), "d1");
    await user.type(screen.getByPlaceholderText("Example: Kashmir Winter Journey"), "Hill Trip");
    await user.type(screen.getByPlaceholderText("Example: 5 nights of snow, houseboats and Gulmarg"), "A short circuit");
    await user.type(screen.getByPlaceholderText("Example: Arrive in Srinagar, stay on a houseboat, then visit Gulmarg."), "A winter trip");
    await user.type(screen.getByPlaceholderText("Example: 4"), "0");
    await user.type(screen.getByPlaceholderText("Example: 5"), "5");
    await user.type(screen.getByPlaceholderText("Example: 18999"), "18000");
    await user.click(screen.getByRole("button", { name: "Save new trip" }));
    expect(await screen.findByText("Nights must be 1 or more. Example: 4")).toBeInTheDocument();
    await user.clear(screen.getByPlaceholderText("Example: 4"));
    await user.type(screen.getByPlaceholderText("Example: 4"), "4");
    await user.clear(screen.getByPlaceholderText("Example: 5"));
    await user.type(screen.getByPlaceholderText("Example: 5"), "0");
    await user.click(screen.getByRole("button", { name: "Save new trip" }));
    expect(await screen.findByText("Days must be 1 or more. Example: 5")).toBeInTheDocument();
    await user.clear(screen.getByPlaceholderText("Example: 5"));
    await user.type(screen.getByPlaceholderText("Example: 5"), "5");
    await user.clear(screen.getByPlaceholderText("Example: 18999"));
    await user.type(screen.getByPlaceholderText("Example: 18999"), "0");
    await user.click(screen.getByRole("button", { name: "Save new trip" }));
    expect(await screen.findByText("Price must be more than 0. Example: 18999")).toBeInTheDocument();
  });

  it("keeps Super Admin bookings simple to confirm, cancel, and finish", async () => {
    const user = userEvent.setup();
    const api = await import("../services/adminApi");
    setSession("token", { id: "admin", email: "admin@ttd", fullName: "Amit", roles: ["SUPER_ADMIN"] });
    vi.mocked(api.getAdminBookings).mockResolvedValue([
      {
        id: "b1",
        bookingNumber: "TTD1",
        status: "PENDING_PAYMENT",
        totalPaise: 2500000,
        payableNowPaise: 100,
        amountPaidPaise: 0,
        user: { fullName: "Asha", email: "a@b.c" },
        trip: { title: "Kashmir" },
        travellers: [{ fullName: "Asha Rao" }, { fullName: "Riya Rao" }],
        payments: [],
        occupancy: "Triple",
        travellerCount: 2,
      },
      {
        id: "b2",
        bookingNumber: "TTD2",
        status: "CONFIRMED",
        totalPaise: 2500000,
        payableNowPaise: 100,
        amountPaidPaise: 100,
        user: { fullName: "Neha", email: "n@b.c", phone: "9876500000" },
        trip: { title: "Spiti" },
        travellers: [{ fullName: "Neha" }],
        payments: [{ id: "p2", amountPaise: 100, provider: "phonepe", providerPaymentId: "UPI999", status: "CAPTURED" }],
        occupancy: "Double",
        travellerCount: 1,
        batch: { startDate: "2026-12-26T04:00:00.000Z", endDate: "2026-12-31T04:00:00.000Z", pickupLocation: "Delhi" },
      },
      {
        id: "b3",
        bookingNumber: "TTD3",
        status: "CANCELLED",
        totalPaise: 2500000,
        amountPaidPaise: 0,
        user: { fullName: "Kabir" },
        trip: { title: "Manali" },
        travellers: [],
        payments: [{ id: "p3", amountPaise: 100, provider: "phonepe", providerPaymentId: "UPI000", status: "PENDING" }],
        travellerCount: 1,
      },
    ]);

    renderPage(<AdminConsole />, "/admin?section=bookings");
    expect(await screen.findByText("Asha Rao")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /Waiting/ }));
    expect(screen.getByText("No payment submitted yet.")).toBeInTheDocument();
    expect(screen.getByText(/2 travellers/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel booking" }));
    await acceptDialog(user, "Go back");
    expect(api.updateAdminBooking).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancel booking" }));
    await acceptDialog(user, "Yes, cancel booking");
    expect(api.updateAdminBooking).toHaveBeenCalled();
    await user.type(screen.getByPlaceholderText("Example: Asha, TTD1, or UPI number"), "zzzz");
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(await screen.findByText("No bookings match that search.")).toBeInTheDocument();
    await user.clear(screen.getByPlaceholderText("Example: Asha, TTD1, or UPI number"));
    await user.click(screen.getByRole("tab", { name: "Confirmed" }));
    expect(await screen.findByText("Neha")).toBeInTheDocument();
    expect(screen.getByText("Payment details cannot be changed.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mark trip completed" }));
    await user.click(screen.getByRole("tab", { name: "Cancelled" }));
    expect(await screen.findByText("Kabir")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Not received" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Yes, received" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "All" }));
    expect((await screen.findAllByText(/TTD/)).length).toBeGreaterThan(1);
  });
});
