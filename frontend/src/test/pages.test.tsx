import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SiteLayout } from "../components/layout/SiteLayout";
import { setSession } from "../lib/auth";
import { rememberTrip } from "../lib/recent";
import { AccountPage, LoginCallbackPage, LoginPage } from "../pages/AuthPages";
import { DestinationPage, DestinationsPage } from "../pages/DestinationPage";
import { EnquiryPage } from "../pages/EnquiryPage";
import { HomePage } from "../pages/HomePage";
import { NotFoundPage } from "../pages/NotFoundPage";
import { AboutPage, BlogDetailPage, BlogsPage, FaqsPage, PolicyPage, ReviewsPage } from "../pages/SimplePages";
import { TripDetailPage } from "../pages/TripDetailPage";
import { TripsPage } from "../pages/TripsPage";
import { booking, destination, homePayload, quote, tripCard, tripDetail } from "./fixtures";
import { renderPage, renderRoute } from "./render";

vi.mock("../services/api", () => ({
  getHome: vi.fn(),
  getTrips: vi.fn(),
  getTrip: vi.fn(),
  getDestinations: vi.fn(),
  getDestination: vi.fn(),
  getFaqs: vi.fn(),
  getReviews: vi.fn(),
  getBlogs: vi.fn(),
  getBlog: vi.fn(),
  getPage: vi.fn(),
  getPublicSettings: vi.fn(),
  submitEnquiry: vi.fn(),
  subscribeNewsletter: vi.fn(),
  login: vi.fn(),
  register: vi.fn(),
  getAuthProviders: vi.fn(),
  getMe: vi.fn(),
  exchangeOAuth: vi.fn(),
  oauthStartUrl: (provider: string) => `/api/v1/auth/oauth/${provider}`,
  quoteBooking: vi.fn(),
  createBooking: vi.fn(),
  payAdvance: vi.fn(),
  applyCoupon: vi.fn(),
  cancelBooking: vi.fn(),
  updateProfile: vi.fn(),
  getMyBookings: vi.fn(),
  getWishlist: vi.fn(),
  addWishlist: vi.fn(),
  removeWishlist: vi.fn(),
}));

describe("public pages", () => {
  beforeEach(async () => {
    const api = await import("../services/api");
    vi.mocked(api.getHome).mockResolvedValue(homePayload);
    vi.mocked(api.getTrips).mockResolvedValue([tripCard]);
    vi.mocked(api.getTrip).mockResolvedValue(tripDetail);
    vi.mocked(api.getDestinations).mockResolvedValue([destination]);
    vi.mocked(api.getDestination).mockResolvedValue(destination);
    vi.mocked(api.getFaqs).mockResolvedValue(homePayload.faqs);
    vi.mocked(api.getReviews).mockResolvedValue([
      { id: "r1", rating: 5, body: "Loved it", user: { fullName: "Asha" }, trip: { title: "Kashmir", slug: "kashmir-winter-journey" } },
    ]);
    vi.mocked(api.getBlogs).mockResolvedValue(homePayload.blogs);
    vi.mocked(api.getBlog).mockResolvedValue({ ...homePayload.blogs[0], body: "Carry thermals." });
    vi.mocked(api.getPage).mockResolvedValue({ key: "terms", title: "Terms of booking", body: "Advance first." });
    vi.mocked(api.getPublicSettings).mockResolvedValue({
      brandName: "The Travel Diaries",
      ownerName: "Amit Kumar",
      phone: "9103369258",
      whatsapp: "9103369258",
      email: "workwiththetraveldiaries@gmail.com",
      defaultAdvancePaise: 100000,
      tagline: "Every Journey Has a Story. Let's Create Yours.",
    });
    vi.mocked(api.quoteBooking).mockResolvedValue(quote);
    vi.mocked(api.getMyBookings).mockResolvedValue([booking]);
    vi.mocked(api.getWishlist).mockResolvedValue([tripCard]);
    vi.mocked(api.submitEnquiry).mockResolvedValue({ id: "e1" });
    vi.mocked(api.login).mockResolvedValue({ token: "t", user: { id: "1", email: "a@b.c", fullName: "Asha" } });
    vi.mocked(api.register).mockResolvedValue({ token: "t", user: { id: "1", email: "a@b.c", fullName: "Asha" } });
    vi.mocked(api.getAuthProviders).mockResolvedValue({ google: false, facebook: false, instagram: false });
    vi.mocked(api.exchangeOAuth).mockResolvedValue({ token: "oauth", user: { id: "1", email: "a@b.c", fullName: "Asha" } });
    vi.mocked(api.createBooking).mockResolvedValue(booking);
    vi.mocked(api.payAdvance).mockResolvedValue({ ...booking, status: "PARTIALLY_PAID" });
    vi.mocked(api.applyCoupon).mockResolvedValue({ ...booking, totalPaise: 2450000 });
    vi.mocked(api.cancelBooking).mockResolvedValue({ ...booking, status: "CANCELLED" });
    vi.mocked(api.updateProfile).mockResolvedValue({ id: "1", email: "a@b.c", fullName: "Asha Rao", phone: "9876543210" });
    vi.mocked(api.addWishlist).mockResolvedValue({ tripId: tripCard.id });
    vi.mocked(api.removeWishlist).mockResolvedValue({ tripId: tripCard.id });
  });

  it("renders home, search, filters, and recently viewed", async () => {
    const api = await import("../services/api");
    const user = userEvent.setup();
    rememberTrip("kashmir-winter-journey");
    renderPage(<HomePage />);
    expect(await screen.findByText("Every Journey Has a Story. Let's Create Yours.")).toBeInTheDocument();
    expect(screen.getByText("Recently viewed")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "India" }));
    await user.click(screen.getByRole("button", { name: "International" }));
    await user.type(screen.getByPlaceholderText("Where do you want to go?"), "Kashmir");
    await user.click(screen.getByRole("button", { name: "Search" }));
    vi.mocked(api.getHome).mockResolvedValueOnce({
      ...homePayload,
      cms: {
        brandName: "The Travel Diaries",
        ownerName: "Amit Kumar",
        phone: "9103369258",
        whatsapp: "9103369258",
        email: "workwiththetraveldiaries@gmail.com",
        defaultAdvancePaise: 100000,
        tagline: "Custom tagline",
        heroImageUrl: "/places/manali.jpg",
        heroEyebrow: "TTD",
        searchPlaceholder: "Search journeys",
        groupAgeValue: "18-35",
        groupAgeLabel: "Group age",
        featuredTitle: "Featured now",
        blogsTitle: "Notes",
      },
    });
    renderPage(<HomePage />);
    expect(await screen.findByText("Custom tagline")).toBeInTheDocument();
  });

  it("shows home and trips error and empty states", async () => {
    const api = await import("../services/api");
    vi.mocked(api.getHome).mockRejectedValueOnce(new Error("down"));
    renderPage(<HomePage />);
    expect(await screen.findByText("Could not load trips. Check that the API is running.")).toBeInTheDocument();

    vi.mocked(api.getTrips).mockRejectedValueOnce(new Error("down"));
    renderPage(<TripsPage />);
    expect(await screen.findByText("Could not load trips. Try again in a moment.")).toBeInTheDocument();

    vi.mocked(api.getTrips).mockResolvedValueOnce([]);
    renderPage(<TripsPage />, "/trips?q=none");
    expect(await screen.findByText("No trips match these filters.")).toBeInTheDocument();
  });

  it("updates trip filters", async () => {
    const user = userEvent.setup();
    renderPage(<TripsPage />);
    expect(await screen.findByText("Explore trips")).toBeInTheDocument();
    await user.selectOptions(screen.getByDisplayValue("India and international"), "DOMESTIC");
    await user.selectOptions(screen.getByDisplayValue("All destinations"), "kashmir");
    await user.selectOptions(screen.getByDisplayValue("All styles"), "treks");
    await user.selectOptions(screen.getByDisplayValue("Any month"), "12");
    await user.selectOptions(screen.getByDisplayValue("Featured first"), "price");
    await user.selectOptions(screen.getByDisplayValue("Any budget"), "2500000");
    await user.selectOptions(screen.getByDisplayValue("Any duration"), "6");
    await user.selectOptions(screen.getByDisplayValue("Any availability"), "true");
    await user.type(screen.getByPlaceholderText("Search trips"), "Kashmir");
    await user.tab();
    await user.clear(screen.getByPlaceholderText("Search trips"));
    await user.tab();
  });

  it("renders destinations, reviews, faqs, blogs, policies, about, and 404", async () => {
    const api = await import("../services/api");
    renderPage(<DestinationsPage />);
    expect(await screen.findByText("Kashmir")).toBeInTheDocument();
    renderRoute("/destinations/:slug", <DestinationPage />, "/destinations/kashmir");
    expect(await screen.findByText("A winter valley")).toBeInTheDocument();
    renderPage(<ReviewsPage />);
    expect(await screen.findByText("Loved it")).toBeInTheDocument();
    renderPage(<FaqsPage />);
    expect(await screen.findByText("How do I book?")).toBeInTheDocument();
    renderPage(<BlogsPage />);
    expect(await screen.findByText("Packing for snow")).toBeInTheDocument();
    renderRoute("/blogs/:slug", <BlogDetailPage />, "/blogs/packing-for-snow");
    expect(await screen.findByText("Carry thermals.")).toBeInTheDocument();
    renderRoute("/policies/:key", <PolicyPage />, "/policies/terms");
    expect(await screen.findByText("Terms of booking")).toBeInTheDocument();
    renderPage(<AboutPage />);
    expect(await screen.findByText("About The Travel Diaries")).toBeInTheDocument();
    vi.mocked(api.getPage).mockResolvedValueOnce({ key: "about", title: "Our story", body: "We plan group journeys." });
    renderPage(<AboutPage />);
    expect(await screen.findByText("Our story")).toBeInTheDocument();
    renderPage(<NotFoundPage />);
    expect(screen.getByText("This trail does not exist")).toBeInTheDocument();
  });

  it("shows missing destination, blog, and policy states", async () => {
    const api = await import("../services/api");
    vi.mocked(api.getDestination).mockRejectedValueOnce(new Error("missing"));
    renderRoute("/destinations/:slug", <DestinationPage />, "/destinations/missing");
    expect(await screen.findByText("Destination not found.")).toBeInTheDocument();
    vi.mocked(api.getBlog).mockRejectedValueOnce(new Error("missing"));
    renderRoute("/blogs/:slug", <BlogDetailPage />, "/blogs/missing");
    expect(await screen.findByText("Story not found.")).toBeInTheDocument();
    vi.mocked(api.getPage).mockRejectedValueOnce(new Error("missing"));
    renderRoute("/policies/:key", <PolicyPage />, "/policies/missing");
    expect(await screen.findByText("Page not found.")).toBeInTheDocument();
  });

  it("submits enquiry success and failure, including custom fields", async () => {
    const api = await import("../services/api");
    const user = userEvent.setup();
    renderPage(<EnquiryPage type="CUSTOM" title="Customized trips" intro="Share dates" />);
    await user.type(screen.getByPlaceholderText("Name"), "Asha Rao");
    await user.type(screen.getByPlaceholderText("Email"), "asha@example.com");
    await user.type(screen.getByPlaceholderText("Mobile"), "9876543210");
    await user.type(screen.getByPlaceholderText("Travel dates"), "March");
    await user.click(screen.getByRole("button", { name: "Send enquiry" }));
    expect(await screen.findByText("Thanks. Our team will contact you shortly.")).toBeInTheDocument();
    expect(screen.queryByText("Could not send the enquiry. Check the details and try again.")).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText("Name")).toHaveValue("");

    vi.mocked(api.submitEnquiry).mockRejectedValueOnce(new Error("fail"));
    const contact = renderPage(<EnquiryPage type="CONTACT" title="Contact us" intro="Write to us" />);
    await user.type(contact.getByPlaceholderText("Name"), "Asha Rao");
    await user.type(contact.getByPlaceholderText("Email"), "asha@example.com");
    await user.type(contact.getByPlaceholderText("Mobile"), "9876543210");
    await user.click(contact.getByRole("button", { name: "Send enquiry" }));
    expect((await contact.findAllByText("Could not send the enquiry. Check the details and try again.")).length).toBeGreaterThan(0);
  });

  it("logs in, registers, and shows auth errors", async () => {
    const api = await import("../services/api");
    const user = userEvent.setup();
    renderRoute("/login", <LoginPage />, "/login");
    await user.type(screen.getByPlaceholderText("Email"), "a@b.c");
    await user.type(screen.getByPlaceholderText("Password"), "password1");
    await user.click(screen.getByRole("button", { name: "Login" }));
    expect(await screen.findByText("Account screen")).toBeInTheDocument();
    expect(screen.getByText("You have logged in successfully")).toBeInTheDocument();

    vi.mocked(api.login).mockResolvedValueOnce({ token: "admin", user: { id: "9", email: "admin@ttd", fullName: "Amit", roles: ["SUPER_ADMIN"] } });
    const adminLogin = renderRoute("/login", <LoginPage />, "/login");
    await user.type(adminLogin.getByPlaceholderText("Email"), "admin@ttd");
    await user.type(adminLogin.getByPlaceholderText("Password"), "password1");
    await user.click(adminLogin.getByRole("button", { name: "Login" }));
    expect(await adminLogin.findByText("Admin screen")).toBeInTheDocument();

    const registerView = renderRoute("/login", <LoginPage />, "/login");
    await user.click(registerView.getByRole("button", { name: "Need an account? Register" }));
    await user.type(registerView.getByPlaceholderText("Full name"), "Asha Rao");
    await user.type(registerView.getByPlaceholderText("Email"), "a@b.c");
    await user.type(registerView.getByPlaceholderText("Password"), "password1");
    await user.click(registerView.getByRole("button", { name: "Register" }));
    expect(await registerView.findByText("Account screen")).toBeInTheDocument();

    vi.mocked(api.login).mockRejectedValueOnce(new Error("fail"));
    const failed = renderRoute("/login", <LoginPage />, "/login");
    await user.type(failed.getByPlaceholderText("Email"), "a@b.c");
    await user.type(failed.getByPlaceholderText("Password"), "password1");
    await user.click(failed.getByRole("button", { name: "Login" }));
    expect((await failed.findAllByText("Could not continue. Check your details and try again.")).length).toBeGreaterThan(0);
  });

  it("offers Google, Facebook, and Instagram login and handles social callback states", async () => {
    const api = await import("../services/api");
    const user = userEvent.setup();
    renderRoute("/login", <LoginPage />, "/login?oauth=unavailable");
    expect(screen.getByRole("link", { name: "Continue with Google" })).toHaveAttribute("href", "/api/v1/auth/oauth/google");
    expect(screen.getByRole("link", { name: "Continue with Facebook" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue with Instagram" })).toBeInTheDocument();
    expect(screen.getAllByText("This social login is not configured yet. Use email, or add the provider keys and try again.").length).toBeGreaterThan(0);

    const unconfigured = renderRoute("/login", <LoginPage />, "/login");
    await user.click(unconfigured.getByRole("link", { name: "Continue with Google" }));
    expect((await unconfigured.findAllByText("Google login is not configured yet. Use email, or add the provider keys and try again.")).length).toBeGreaterThan(0);

    vi.mocked(api.getAuthProviders).mockResolvedValue({ google: true, facebook: true, instagram: true });
    const configured = renderRoute("/login", <LoginPage />, "/login");
    expect(configured.getByRole("link", { name: "Continue with Instagram" })).toHaveAttribute("href", "/api/v1/auth/oauth/instagram");

    renderRoute("/login/callback", <LoginCallbackPage />, "/login/callback?code=abcdefghijklmnopqrstuvwxyz");
    expect(await screen.findByText("Account screen")).toBeInTheDocument();

    vi.mocked(api.exchangeOAuth).mockRejectedValueOnce(new Error("expired"));
    renderRoute("/login/callback", <LoginCallbackPage />, "/login/callback?code=abcdefghijklmnopqrstuvwxyz");
    expect(await screen.findByText("Login screen")).toBeInTheDocument();

    renderRoute("/login/callback", <LoginCallbackPage />, "/login/callback");
    expect(await screen.findByText("Login screen")).toBeInTheDocument();

    renderRoute("/login", <LoginPage />, "/login?code=abcdefghijklmnopqrstuvwxyz");
    expect(await screen.findByText("Callback screen")).toBeInTheDocument();
  });

  it("asks guests to login and lets travellers manage account bookings", async () => {
    const user = userEvent.setup();
    renderPage(<AccountPage />);
    expect(screen.getByText(/Please/)).toBeInTheDocument();

    setSession("token", { id: "1", email: "a@b.c", fullName: "Asha" });
    localStorage.setItem("ttd_token", "token");
    renderPage(<AccountPage />);
    expect(await screen.findByText("Hello, Asha")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save profile" }));
    expect(await screen.findByText("Profile updated.")).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText("Coupon code"), "TTD500");
    await user.click(screen.getByRole("button", { name: "Apply coupon" }));
    expect(await screen.findByText("Coupon applied.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Pay advance" }));
    await user.click(screen.getByRole("button", { name: "Cancel booking" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.click(screen.getByRole("button", { name: "Logout" }));
  });

  it("books a trip, applies a coupon, shares, and handles sold out", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
    renderRoute("/trips/:slug", <TripDetailPage />, "/trips/kashmir-winter-journey");
    expect(await screen.findByRole("heading", { level: 1, name: "Kashmir Winter Journey" })).toBeInTheDocument();
    Object.defineProperty(navigator, "share", { configurable: true, value: vi.fn().mockResolvedValue(undefined) });
    await user.click(screen.getByRole("button", { name: "Share trip" }));
    expect((await screen.findAllByText("Trip shared successfully")).length).toBeGreaterThan(0);
    Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
    await user.click(screen.getByRole("button", { name: "Share trip" }));
    expect(await screen.findByText("Trip link copied.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Print itinerary" }));
    await user.click(screen.getByRole("button", { name: "Save to wishlist" }));
    expect(await screen.findByText("Login screen")).toBeInTheDocument();

    setSession("token", { id: "1", email: "a@b.c", fullName: "Asha" });
    renderRoute("/trips/:slug", <TripDetailPage />, "/trips/kashmir-winter-journey");
    expect(await screen.findByDisplayValue("Triple")).toBeInTheDocument();
    await user.selectOptions(screen.getByDisplayValue("Triple"), "Double");
    await user.type(screen.getByPlaceholderText("Traveller 1 name"), "Asha Rao");
    await user.click(screen.getByRole("button", { name: "Reserve with advance" }));
    expect((await screen.findAllByText(/Booking TTD-1 created/)).length).toBeGreaterThan(0);
    await user.type(screen.getByPlaceholderText("Coupon code"), "TTD500");
    await user.click(screen.getByRole("button", { name: "Apply" }));
    expect((await screen.findAllByText(/Coupon applied/)).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Save to wishlist" }));
    expect((await screen.findAllByText(/Saved to your wishlist/)).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Pay advance now" }));
    await waitFor(() => expect(screen.getByText("Account screen")).toBeInTheDocument());
  });

  it("shows trip not found and sold-out booking state", async () => {
    const api = await import("../services/api");
    vi.mocked(api.getTrip).mockImplementation(async (slug: string) => {
      if (slug === "missing") throw new Error("missing");
      return {
        ...tripDetail,
        images: [],
        reviews: [],
        related: [],
        highlights: [],
        thingsToCarry: null,
        cancellationPolicy: null,
        pricing: [],
        departures: [{ ...tripDetail.departures[0], seatsAvailable: 0, status: "SOLD_OUT" }],
      };
    });
    renderRoute("/trips/:slug", <TripDetailPage />, "/trips/missing");
    expect(await screen.findByText("Trip not found.")).toBeInTheDocument();

    vi.mocked(api.getTrip).mockResolvedValueOnce({
      ...tripDetail,
      images: [],
      reviews: [],
      related: [],
      highlights: [],
      thingsToCarry: null,
      cancellationPolicy: null,
      pricing: [],
      departures: [{ ...tripDetail.departures[0], seatsAvailable: 0, status: "SOLD_OUT" }],
    });
    renderRoute("/trips/:slug", <TripDetailPage />, "/trips/kashmir-winter-journey");
    expect(await screen.findByRole("button", { name: "Sold out" })).toBeDisabled();
    expect(screen.getByText("No published reviews yet.")).toBeInTheDocument();
    setSession("token", { id: "1", email: "a@b.c", fullName: "Asha" });
    const form = screen.getByRole("button", { name: "Sold out" }).closest("form");
    fireEvent.submit(form!);
    expect((await screen.findAllByText("This departure has no seats left.")).length).toBeGreaterThan(0);
  });

  it("renders the site layout shell", async () => {
    renderPage(<SiteLayout />);
    expect((await screen.findAllByText("The Travel Diaries")).length).toBeGreaterThan(0);
  });

  it("shows branded loaders while pages are fetching", async () => {
    const api = await import("../services/api");
    const pending = () => new Promise<never>(() => undefined);
    vi.mocked(api.getHome).mockImplementation(pending);
    vi.mocked(api.getTrips).mockImplementation(pending);
    vi.mocked(api.getTrip).mockImplementation(pending);
    vi.mocked(api.getDestinations).mockImplementation(pending);
    vi.mocked(api.getDestination).mockImplementation(pending);
    vi.mocked(api.getReviews).mockImplementation(pending);
    vi.mocked(api.getFaqs).mockImplementation(pending);
    vi.mocked(api.getBlogs).mockImplementation(pending);
    vi.mocked(api.getBlog).mockImplementation(pending);
    vi.mocked(api.getPage).mockImplementation(pending);
    vi.mocked(api.getMyBookings).mockImplementation(pending);
    vi.mocked(api.getWishlist).mockImplementation(pending);

    renderPage(<HomePage />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading journeys…");
    renderPage(<TripsPage />);
    expect(screen.getByText("Loading trips…")).toBeInTheDocument();
    renderRoute("/trips/:slug", <TripDetailPage />, "/trips/kashmir-winter-journey");
    expect(screen.getByText("Loading trip…")).toBeInTheDocument();
    renderPage(<DestinationsPage />);
    expect(screen.getByText("Loading destinations…")).toBeInTheDocument();
    renderRoute("/destinations/:slug", <DestinationPage />, "/destinations/kashmir");
    expect(screen.getByText("Loading destination…")).toBeInTheDocument();
    renderPage(<ReviewsPage />);
    expect(screen.getByText("Loading reviews…")).toBeInTheDocument();
    renderPage(<FaqsPage />);
    expect(screen.getByText("Loading FAQs…")).toBeInTheDocument();
    renderPage(<BlogsPage />);
    expect(screen.getByText("Loading stories…")).toBeInTheDocument();
    renderRoute("/blogs/:slug", <BlogDetailPage />, "/blogs/packing-for-snow");
    expect(screen.getByText("Loading story…")).toBeInTheDocument();
    renderRoute("/policies/:key", <PolicyPage />, "/policies/terms");
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    setSession("token", { id: "1", email: "a@b.c", fullName: "Asha" });
    renderPage(<AccountPage />);
    expect(screen.getByText("Loading your account…")).toBeInTheDocument();
  });
});
