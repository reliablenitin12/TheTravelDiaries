import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Reveal } from "../components/motion/Reveal";
import { TripCardView } from "../components/trips/TripCardView";
import { setSession } from "../lib/auth";
import { AccountPage } from "../pages/AuthPages";
import { DestinationPage } from "../pages/DestinationPage";
import { HomePage } from "../pages/HomePage";
import { TripDetailPage } from "../pages/TripDetailPage";
import { booking, destination, homePayload, quote, tripCard, tripDetail } from "./fixtures";
import { renderPage, renderRoute } from "./render";

vi.mock("../services/api", () => ({
  getHome: vi.fn(),
  getTrips: vi.fn(),
  getTrip: vi.fn(),
  getDestination: vi.fn(),
  quoteBooking: vi.fn(),
  createBooking: vi.fn(),
  payAdvance: vi.fn(),
  applyCoupon: vi.fn(),
  addWishlist: vi.fn(),
  getMyBookings: vi.fn(),
  getWishlist: vi.fn(),
  updateProfile: vi.fn(),
  cancelBooking: vi.fn(),
  getPublicSettings: vi.fn(),
}));

vi.mock("framer-motion", async () => {
  const actual = await vi.importActual<typeof import("framer-motion")>("framer-motion");
  return { ...actual, useReducedMotion: () => true };
});

describe("edge cases and reduced motion", () => {
  beforeEach(async () => {
    const api = await import("../services/api");
    vi.mocked(api.getHome).mockResolvedValue({ ...homePayload, featured: [], bestsellers: [], backpacking: [], treks: [], international: [] });
    vi.mocked(api.getTrips).mockResolvedValue([]);
    vi.mocked(api.getTrip).mockResolvedValue(tripDetail);
    vi.mocked(api.getPublicSettings).mockResolvedValue({
      brandName: "The Travel Diaries",
      ownerName: "Amit Kumar",
      phone: "9103369258",
      whatsapp: "9103369258",
      email: "workwiththetraveldiaries@gmail.com",
      defaultAdvancePaise: 100000,
      tagline: "Every Journey Has a Story. Let's Create Yours.",
    });
    vi.mocked(api.getDestination).mockResolvedValue({ ...destination, description: undefined, bestTimeToVisit: null, trips: undefined });
    vi.mocked(api.quoteBooking).mockResolvedValue(quote);
    vi.mocked(api.getMyBookings).mockResolvedValue([]);
    vi.mocked(api.getWishlist).mockResolvedValue([]);
    vi.mocked(api.updateProfile).mockRejectedValue(new Error("fail"));
    vi.mocked(api.applyCoupon).mockRejectedValue(new Error("fail"));
    vi.mocked(api.payAdvance).mockRejectedValue(new Error("fail"));
    vi.mocked(api.cancelBooking).mockRejectedValue(new Error("fail"));
    vi.mocked(api.createBooking).mockRejectedValue(new Error("fail"));
    vi.mocked(api.addWishlist).mockRejectedValue(new Error("fail"));
  });

  it("renders reduced-motion wrappers, empty home rows, and a one-review card", async () => {
    renderPage(
      <Reveal>
        <p>Still copy</p>
      </Reveal>,
    );
    expect(screen.getByText("Still copy")).toBeInTheDocument();
    renderPage(<TripCardView trip={{ ...tripCard, rating: 5, reviewCount: 1 }} />);
    expect(screen.getByText("5 · 1 review")).toBeInTheDocument();
    renderPage(<HomePage />);
    expect(await screen.findByText("Upcoming departures")).toBeInTheDocument();
    renderRoute("/destinations/:slug", <DestinationPage />, "/destinations/kashmir");
    expect(await screen.findByText("Valleys and snow")).toBeInTheDocument();
  });

  it("handles account and booking failures", async () => {
    const user = userEvent.setup();
    setSession("token", { id: "1", email: "a@b.c", fullName: "Asha" });
    const api = await import("../services/api");
    vi.mocked(api.getMyBookings).mockResolvedValue([booking]);
    renderPage(<AccountPage />);
    expect(await screen.findByText("Hello, Asha")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save profile" }));
    expect((await screen.findAllByText("Could not update profile. Check the mobile number and try again.")).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Apply coupon" }));
    expect((await screen.findAllByText("Coupon could not be applied.")).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Pay advance" }));
    expect((await screen.findAllByText("Could not record the advance.")).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Cancel booking" }));
    expect((await screen.findAllByText("This booking cannot be cancelled.")).length).toBeGreaterThan(0);
  });

  it("handles trip booking, share, quote, and wishlist failures", async () => {
    const user = userEvent.setup();
    const api = await import("../services/api");
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: vi.fn().mockRejectedValue(new Error("no")),
    });
    setSession("token", { id: "1", email: "a@b.c", fullName: "Asha" });
    vi.mocked(api.quoteBooking).mockRejectedValue(new Error("fail"));
    renderRoute("/trips/:slug", <TripDetailPage />, "/trips/kashmir-winter-journey");
    expect(await screen.findByRole("heading", { level: 1, name: "Kashmir Winter Journey" })).toBeInTheDocument();
    expect(await screen.findByText("Could not price this departure.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Share trip" }));
    expect((await screen.findAllByText("Could not share this trip.")).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: /2026/ }));
    await user.clear(screen.getByDisplayValue("1"));
    await user.type(screen.getByRole("spinbutton"), "2");
    await user.type(screen.getByPlaceholderText("Traveller 1 name"), "Asha Rao");
    await user.type(screen.getByPlaceholderText("Traveller 2 name"), "Riya Rao");
    await user.click(screen.getByRole("button", { name: "Reserve with advance" }));
    expect((await screen.findAllByText("Could not create booking. Check seats, log in, and try again.")).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Save to wishlist" }));
    expect((await screen.findAllByText("Could not save this trip.")).length).toBeGreaterThan(0);

    vi.mocked(api.getTrip).mockResolvedValue({ ...tripDetail, departures: [], reviews: [] });
    renderRoute("/trips/:slug", <TripDetailPage />, "/trips/kashmir-winter-journey");
    expect(await screen.findByText("No upcoming departures.")).toBeInTheDocument();
  });
});
