import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { App } from "../app/App";
import { catalogFilters, homePayload, publicSettings } from "./fixtures";

const api = vi.hoisted(() => ({
  getHome: vi.fn(),
  getPublicSettings: vi.fn(),
  getCategories: vi.fn(),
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
    api.getPublicSettings.mockResolvedValue(publicSettings);
    api.getCategories.mockResolvedValue(catalogFilters.categories);
    api.getTrips.mockResolvedValue([]);
    render(<App />);
    expect(await screen.findByText("Every Journey Has a Story. Let's Create Yours.")).toBeInTheDocument();
  });
});
