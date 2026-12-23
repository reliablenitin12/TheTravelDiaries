import { describe, expect, it } from "vitest";
import { AxiosError } from "axios";
import { getApiErrorMessage } from "../lib/apiError";
import { clearSession, getToken, getUser, isSuperAdmin, setSession } from "../lib/auth";
import { dismissToast, notify, notifyError, notifyInfo, notifySuccess, resetToasts, subscribeToasts } from "../lib/notify";
import { formatDate, formatInr } from "../lib/money";
import { getRecentTrips, rememberTrip } from "../lib/recent";

describe("client helpers", () => {
  it("stores and clears a session, and ignores corrupt user JSON", () => {
    expect(getUser()).toBeNull();
    setSession("token-1", { id: "1", email: "a@b.c", fullName: "Asha" });
    expect(getToken()).toBe("token-1");
    expect(getUser()?.fullName).toBe("Asha");
    expect(isSuperAdmin()).toBe(false);
    setSession("token-1", { id: "1", email: "a@b.c", fullName: "Asha", roles: ["SUPER_ADMIN"] });
    expect(isSuperAdmin()).toBe(true);
    localStorage.setItem("ttd_user", "{bad");
    expect(getUser()).toBeNull();
    clearSession();
    expect(getToken()).toBeNull();
  });

  it("formats money and dates", () => {
    expect(formatInr(2500000)).toContain("25,000");
    expect(formatDate("2026-12-26T04:00:00.000Z")).toMatch(/2026/);
  });

  it("remembers recent trips and recovers from bad storage", () => {
    rememberTrip("kashmir");
    rememberTrip("ladakh");
    rememberTrip("kashmir");
    expect(getRecentTrips()[0]).toBe("kashmir");
    localStorage.setItem("ttd_recent", "{bad");
    expect(getRecentTrips()).toEqual([]);
  });

  it("reads API error messages and falls back when none exist", () => {
    const apiError = new AxiosError("fail");
    apiError.response = {
      status: 409,
      data: { error: { message: "An account with this email already exists" } },
      statusText: "Conflict",
      headers: {},
      config: { headers: {} as never },
    };
    expect(getApiErrorMessage(apiError, "fallback")).toBe("An account with this email already exists");

    const limited = new AxiosError("fail");
    limited.response = {
      status: 429,
      data: "Too many requests",
      statusText: "Too Many Requests",
      headers: {},
      config: { headers: {} as never },
    };
    expect(getApiErrorMessage(limited, "fallback")).toBe("Too many attempts. Please wait a few minutes and try again.");
    expect(getApiErrorMessage(new Error("nope"), "fallback")).toBe("fallback");
  });

  it("queues animated notifications and dismisses them", () => {
    const seen: string[][] = [];
    const unsubscribe = subscribeToasts((items) => seen.push(items.map((item) => item.message)));
    const id = notifySuccess("You have logged in successfully");
    notifyError("Could not continue");
    notifyInfo("Showing all trips");
    notify("One more");
    notify("Past the limit");
    expect(seen.at(-1)?.length).toBe(4);
    dismissToast(id);
    resetToasts();
    unsubscribe();
    expect(seen.at(-1)).toEqual([]);
  });
});
