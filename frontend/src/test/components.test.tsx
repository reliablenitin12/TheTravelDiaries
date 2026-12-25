import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FloatingActions } from "../components/layout/FloatingActions";
import { SiteFooter } from "../components/layout/SiteFooter";
import { SiteHeader } from "../components/layout/SiteHeader";
import { PhotoCarousel } from "../components/media/PhotoCarousel";
import { PageLoader } from "../components/motion/PageLoader";
import { confirmAction } from "../lib/confirm";
import { destinationPhotos } from "../lib/destinationPhotos";
import { PageFade, Reveal } from "../components/motion/Reveal";
import { TripCardView } from "../components/trips/TripCardView";
import { setSession, useSession } from "../lib/auth";
import { notifySuccess } from "../lib/notify";
import { tripCard } from "./fixtures";
import { renderPage } from "./render";

vi.mock("../services/api", () => ({
  submitEnquiry: vi.fn(),
  subscribeNewsletter: vi.fn(),
  getPublicSettings: vi.fn().mockResolvedValue({
    brandName: "The Travel Diaries",
    ownerName: "Amit Kumar",
    phone: "9103369258",
    whatsapp: "9103369258",
    email: "workwiththetraveldiaries@gmail.com",
    defaultAdvancePaise: 100,
    tagline: "Every Journey Has a Story. Let's Create Yours.",
  }),
  getCategories: vi.fn().mockResolvedValue([
    { id: "cat-1", name: "Backpacking", slug: "backpacking" },
    { id: "cat-2", name: "Treks", slug: "treks" },
  ]),
}));

describe("shared components", () => {
  it("renders trip cards with savings, reviews, and missing image", () => {
    renderPage(<TripCardView trip={tripCard} />);
    expect(screen.getByText("Kashmir Winter Journey")).toBeInTheDocument();
    expect(screen.getByText(/Save/)).toBeInTheDocument();
    renderPage(<TripCardView trip={{ ...tripCard, heroImageUrl: null, compareAtPricePaise: null, badge: null, rating: null, reviewCount: 1, dropLocation: null }} />);
    expect(screen.getAllByText("Kashmir Winter Journey").length).toBeGreaterThan(0);
  });

  it("renders reveal wrappers and header search, menu, and account state", async () => {
    const user = userEvent.setup();
    renderPage(
      <Reveal>
        <PageFade>
          <p>Visible copy</p>
        </PageFade>
      </Reveal>,
    );
    expect(screen.getByText("Visible copy")).toBeInTheDocument();
    renderPage(<PageLoader label="Loading journeys…" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading journeys…");

    renderPage(<SiteHeader />);
    await user.type(screen.getByPlaceholderText("Search destination or trip"), "Kashmir");
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.click(screen.getByRole("button", { name: "Menu" }));
    expect(screen.getByText("Corporate")).toBeInTheDocument();
    await user.click(screen.getByText("Corporate"));
    await user.click(screen.getByRole("button", { name: "Menu" }));
    await user.click(screen.getAllByText("Login").at(-1)!);

    setSession("token", { id: "1", email: "a@b.c", fullName: "Asha" });
    renderPage(<SiteHeader />);
    expect(screen.getAllByText("Account").length).toBeGreaterThan(0);
    setSession("token", { id: "9", email: "admin@ttd", fullName: "Amit", roles: ["SUPER_ADMIN"] });
    renderPage(<SiteHeader />);
    expect(screen.getAllByText("Admin").length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Menu" }));
    await user.click(screen.getAllByText("Admin").at(-1)!);
  });

  it("updates the signed-in name when this tab's session changes", async () => {
    function SessionName() {
      const session = useSession();
      return <p>{session?.fullName ?? "Guest"}</p>;
    }
    renderPage(<SessionName />);
    expect(screen.getByText("Guest")).toBeInTheDocument();
    setSession("token", { id: "9", email: "admin@ttd", fullName: "Amit Kumar", roles: ["SUPER_ADMIN"] });
    expect(await screen.findByText("Amit Kumar")).toBeInTheDocument();
  });

  it("submits footer newsletter success and failure", async () => {
    const api = await import("../services/api");
    const user = userEvent.setup();
    vi.mocked(api.subscribeNewsletter).mockResolvedValueOnce({ id: "1" });
    renderPage(<SiteFooter phone="9103369258" email="workwiththetraveldiaries@gmail.com" />);
    await user.type(screen.getByPlaceholderText("Email address"), "hello@example.com");
    await user.click(screen.getByRole("button", { name: "Subscribe" }));
    expect(await screen.findByText("You are on the list.")).toBeInTheDocument();

    vi.mocked(api.subscribeNewsletter).mockRejectedValueOnce(new Error("fail"));
    await user.type(screen.getByPlaceholderText("Email address"), "bad@example.com");
    await user.click(screen.getByRole("button", { name: "Subscribe" }));
    expect((await screen.findAllByText("Could not subscribe. Check the email and try again.")).length).toBeGreaterThan(0);
  });

  it("opens the query modal and handles success and failure", async () => {
    const api = await import("../services/api");
    const user = userEvent.setup();
    vi.mocked(api.submitEnquiry).mockResolvedValueOnce({ id: "1" });
    renderPage(<FloatingActions />);
    await user.click(screen.getByRole("button", { name: "Query" }));
    await user.type(screen.getByPlaceholderText("Name"), "Asha Rao");
    await user.type(screen.getByPlaceholderText("Email"), "asha@example.com");
    await user.type(screen.getByPlaceholderText("Mobile"), "9876543210");
    await user.click(screen.getByRole("button", { name: "Send query" }));
    expect(await screen.findByText("Query received. We will contact you shortly.")).toBeInTheDocument();
    expect(screen.queryByText("Could not send the query. Check the details and try again.")).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText("Name")).toHaveValue("");

    vi.mocked(api.submitEnquiry).mockRejectedValueOnce(new Error("fail"));
    await user.type(screen.getByPlaceholderText("Name"), "Asha Rao");
    await user.type(screen.getByPlaceholderText("Email"), "asha@example.com");
    await user.type(screen.getByPlaceholderText("Mobile"), "9876543210");
    await user.click(screen.getByRole("button", { name: "Send query" }));
    expect((await screen.findAllByText("Could not send the query. Check the details and try again.")).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Close" }));
  });

  it("shows an animated confirmation and escape closes it", async () => {
    const user = userEvent.setup();
    renderPage(<p>Ready</p>);
    const pending = confirmAction({ title: "Leave this page?", message: "Unsaved changes will be lost." });
    expect(await screen.findByRole("alertdialog")).toHaveTextContent("Leave this page?");
    await user.keyboard("{Escape}");
    await expect(pending).resolves.toBe(false);
  });

  it("animates a notification and lets the traveller dismiss it", async () => {
    const user = userEvent.setup();
    renderPage(<p>Ready</p>);
    notifySuccess("You have logged in successfully");
    expect((await screen.findAllByText("You have logged in successfully")).length).toBeGreaterThan(0);
    expect(screen.getByText("Done")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Dismiss notification" }));
    await waitFor(() => expect(screen.queryByText("You have logged in successfully")).not.toBeInTheDocument());
  });

  it("collects unique destination photos and auto-plays a carousel", () => {
    expect(destinationPhotos({ name: "Spiti" })).toEqual([]);
    expect(
      destinationPhotos({
        name: "Spiti",
        heroImageUrl: "/places/spiti.jpg",
        images: [{ url: "/places/spiti.jpg", alt: "Kaza" }, { url: "  " }, { url: "/places/kaza.jpg", alt: null }],
      }),
    ).toEqual([
      { url: "/places/spiti.jpg", alt: "Kaza" },
      { url: "/places/kaza.jpg", alt: "Spiti" },
    ]);
    const { container } = renderPage(<PhotoCarousel images={[]} alt="Empty" />);
    expect(container.querySelector("img")).toBeNull();
    renderPage(<PhotoCarousel images={[{ url: "/places/manali.jpg", alt: "Manali" }]} alt="Manali" imgClassName="h-44" />);
    expect(screen.getByRole("img", { name: "Manali" })).toHaveAttribute("src", "/places/manali.jpg");

    vi.useFakeTimers();
    renderPage(
      <PhotoCarousel
        images={[
          { url: "/places/manali.jpg", alt: "Manali hills" },
          { url: "/places/kasol.jpg", alt: "Kasol" },
          { url: "/places/manali.jpg", alt: "Duplicate" },
        ]}
        alt="Manali"
        intervalMs={1000}
        controls
      />,
    );
    expect(screen.getByRole("img", { name: "Manali hills" })).toHaveClass("is-active");
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole("img", { name: "Kasol" })).toHaveClass("is-active");
    fireEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(screen.getByRole("img", { name: "Manali hills" })).toHaveClass("is-active");
    fireEvent.click(screen.getByRole("button", { name: "Next photo" }));
    expect(screen.getByRole("img", { name: "Kasol" })).toHaveClass("is-active");
    fireEvent.click(screen.getByRole("button", { name: "Show photo 1" }));
    expect(screen.getByRole("img", { name: "Manali hills" })).toHaveClass("is-active");
    fireEvent.mouseEnter(screen.getByLabelText("Manali photos"));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole("img", { name: "Manali hills" })).toHaveClass("is-active");
    fireEvent.mouseLeave(screen.getByLabelText("Manali photos"));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByRole("img", { name: "Kasol" })).toHaveClass("is-active");
    vi.useRealTimers();
  });

  it("does not auto-play photos when motion is turned off", () => {
    const original = window.matchMedia;
    window.matchMedia = (query: string) =>
      ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }) as unknown as MediaQueryList;
    vi.useFakeTimers();
    renderPage(
      <PhotoCarousel
        images={[
          { url: "/places/manali.jpg", alt: "Manali hills" },
          { url: "/places/kasol.jpg", alt: "Kasol" },
        ]}
        alt="Manali"
        intervalMs={1000}
        autoPlay={false}
      />,
    );
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByRole("img", { name: "Manali hills" })).toHaveClass("is-active");
    vi.useRealTimers();
    window.matchMedia = original;
  });
});
