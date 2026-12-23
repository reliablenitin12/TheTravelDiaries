import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { App } from "../app/App";
import { homePayload } from "./fixtures";

const api = vi.hoisted(() => ({
  getHome: vi.fn(),
  getPublicSettings: vi.fn(),
  subscribeNewsletter: vi.fn(),
  submitEnquiry: vi.fn(),
  getTrips: vi.fn(),
  getAuthProviders: vi.fn(),
  exchangeOAuth: vi.fn(),
  oauthStartUrl: (provider: string) => `/api/v1/auth/oauth/${provider}`,
}));

vi.mock("../services/api", () => api);

describe("app shell", () => {
  it("renders the homepage route", async () => {
    api.getHome.mockResolvedValue(homePayload);
    api.getPublicSettings.mockResolvedValue({
      brandName: "The Travel Diaries",
      ownerName: "Amit Kumar",
      phone: "9103369258",
      whatsapp: "9103369258",
      email: "workwiththetraveldiaries@gmail.com",
      defaultAdvancePaise: 100000,
      tagline: "Every Journey Has a Story. Let's Create Yours.",
    });
    api.getTrips.mockResolvedValue([]);
    render(<App />);
    expect(await screen.findByText("Every Journey Has a Story. Let's Create Yours.")).toBeInTheDocument();
  });
});
