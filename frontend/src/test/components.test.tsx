import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { FloatingActions } from "../components/layout/FloatingActions";
import { SiteFooter } from "../components/layout/SiteFooter";
import { SiteHeader } from "../components/layout/SiteHeader";
import { PageLoader } from "../components/motion/PageLoader";
import { PageFade, Reveal } from "../components/motion/Reveal";
import { TripCardView } from "../components/trips/TripCardView";
import { setSession } from "../lib/auth";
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
    defaultAdvancePaise: 100000,
    tagline: "Every Journey Has a Story. Let's Create Yours.",
  }),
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

  it("animates a notification and lets the traveller dismiss it", async () => {
    const user = userEvent.setup();
    renderPage(<p>Ready</p>);
    notifySuccess("You have logged in successfully");
    expect((await screen.findAllByText("You have logged in successfully")).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("button", { name: "Dismiss notification" }));
    await waitFor(() => expect(screen.queryByText("You have logged in successfully")).not.toBeInTheDocument());
  });
});
