import { describe, expect, it, vi } from "vitest";
import { AxiosError } from "axios";
import { getApiErrorMessage } from "../lib/apiError";
import { clearSession, getToken, getUser, isSuperAdmin, setSession } from "../lib/auth";
import { dismissToast, notify, notifyError, notifyInfo, notifySuccess, resetToasts, subscribeToasts } from "../lib/notify";
import { formatDate, formatInr } from "../lib/money";
import { getRecentTrips, rememberTrip } from "../lib/recent";
import { confirmAction, confirmDelete, resetConfirm, resolveConfirm, subscribeConfirm } from "../lib/confirm";
import { isPhonePeMobile, openPhonePeApp } from "../lib/phonepe";
import { installFormValidation, resetFormValidation, validationMessage } from "../lib/formValidate";

describe("client helpers", () => {
  it("stores and clears a session, and ignores corrupt user JSON", () => {
    expect(getUser()).toBeNull();
    setSession("token-1", { id: "1", email: "a@b.c", fullName: "Asha" });
    expect(getToken()).toBe("token-1");
    expect(getUser()?.fullName).toBe("Asha");
    expect(isSuperAdmin()).toBe(false);
    setSession("token-1", { id: "1", email: "a@b.c", fullName: "Asha", roles: ["SUPER_ADMIN"] });
    expect(isSuperAdmin()).toBe(true);
    sessionStorage.setItem("ttd_user", "{bad");
    expect(getUser()).toBeNull();
    clearSession();
    expect(getToken()).toBeNull();
  });

  it("keeps this tab's session when another tab writes a shared login", () => {
    setSession("admin-token", { id: "9", email: "admin@ttd", fullName: "Amit", roles: ["SUPER_ADMIN"] });
    localStorage.setItem("ttd_token", "traveller-token");
    localStorage.setItem("ttd_user", JSON.stringify({ id: "1", email: "a@b.c", fullName: "Asha", roles: [] }));
    expect(getToken()).toBe("admin-token");
    expect(isSuperAdmin()).toBe(true);
    sessionStorage.clear();
    expect(getToken()).toBe("traveller-token");
    expect(getUser()?.fullName).toBe("Asha");
    clearSession();
    localStorage.setItem("ttd_token", "legacy-token");
    expect(getToken()).toBe("legacy-token");
    clearSession();
    localStorage.setItem("ttd_user", JSON.stringify({ id: "2", email: "b@c.d", fullName: "Legacy" }));
    expect(getUser()?.fullName).toBe("Legacy");
    clearSession();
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

  it("opens and resolves animated confirmations", async () => {
    const seen: Array<string | null> = [];
    const unsubscribe = subscribeConfirm((request) => seen.push(request?.title ?? null));
    const first = confirmAction("Save this change?");
    const second = confirmDelete("Kashmir", "All trips for this place will also be deleted.");
    await expect(first).resolves.toBe(false);
    resolveConfirm(true);
    await expect(second).resolves.toBe(true);
    resetConfirm();
    unsubscribe();
    expect(seen).toContain("Delete this?");
  });

  it("detects PhonePe mobile browsers and opens the PhonePe app link", () => {
    expect(isPhonePeMobile("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)")).toBe(false);
    expect(isPhonePeMobile("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)")).toBe(true);
    expect(isPhonePeMobile("Mozilla/5.0 (Linux; Android 14)")).toBe(true);
    const assign = vi.fn();
    Object.defineProperty(window, "location", { configurable: true, value: { assign } });
    openPhonePeApp("phonepe://pay?pa=owner@upi");
    expect(assign).toHaveBeenCalledWith("phonepe://pay?pa=owner@upi");
  });

  it("turns field problems into toast messages and ignores a second invalid field", async () => {
    resetFormValidation();
    installFormValidation();
    installFormValidation();
    const form = document.createElement("form");
    const name = document.createElement("input");
    name.name = "name";
    name.required = true;
    name.setAttribute("aria-label", "Full name");
    const email = document.createElement("input");
    email.type = "email";
    email.value = "bad";
    email.setAttribute("aria-label", "Email");
    const short = document.createElement("input");
    short.minLength = 3;
    short.value = "Hi";
    short.setAttribute("aria-label", "Trip title");
    const long = document.createElement("input");
    long.maxLength = 3;
    long.value = "Hello";
    const nights = document.createElement("input");
    nights.type = "number";
    nights.min = "1";
    nights.value = "0";
    nights.setAttribute("aria-label", "Nights");
    const seats = document.createElement("input");
    seats.type = "number";
    seats.max = "4";
    seats.value = "9";
    seats.setAttribute("aria-label", "Seats");
    const phone = document.createElement("input");
    phone.name = "phone";
    phone.pattern = "[6-9][0-9]{9}";
    phone.value = "123";
    const code = document.createElement("input");
    code.pattern = "[A-Z]+";
    code.value = "ab";
    code.setAttribute("aria-label", "Code");
    const custom = document.createElement("input");
    custom.required = true;
    custom.dataset.invalidMessage = "Destination name needs at least 2 letters. Example: Manali";
    const unnamed = document.createElement("input");
    unnamed.required = true;
    form.append(name, email, short, long, nights, seats, phone, code, custom, unnamed);
    document.body.append(form);

    expect(validationMessage(name)).toBe("Enter Full name.");
    expect(validationMessage(email)).toBe("Enter a valid email.");
    expect(validationMessage(short)).toBe("Trip title needs at least 3 letters.");
    expect(validationMessage(long)).toBe("This field must be 3 letters or fewer.");
    expect(validationMessage(nights)).toBe("Nights must be at least 1.");
    expect(validationMessage(seats)).toBe("Seats must be 4 or less.");
    expect(validationMessage(phone)).toBe("Enter a 10-digit Indian mobile number.");
    expect(validationMessage(code)).toBe("Enter a valid Code.");
    expect(validationMessage(custom)).toBe("Destination name needs at least 2 letters. Example: Manali");
    expect(validationMessage(unnamed)).toBe("Enter This field.");

    const seen: string[] = [];
    const unsubscribe = subscribeToasts((items) => seen.push(items.at(-1)?.message ?? ""));
    const toastForm = document.createElement("form");
    const toastName = document.createElement("input");
    toastName.required = true;
    toastName.setAttribute("aria-label", "Full name");
    const toastEmail = document.createElement("input");
    toastEmail.type = "email";
    toastEmail.value = "bad";
    toastEmail.setAttribute("aria-label", "Email");
    toastForm.append(toastName, toastEmail);
    document.body.append(toastForm);
    toastName.dispatchEvent(new Event("invalid", { bubbles: true, cancelable: true }));
    toastEmail.dispatchEvent(new Event("invalid", { bubbles: true, cancelable: true }));
    expect(seen.filter(Boolean).at(-1)).toBe("Enter Full name.");
    toastForm.remove();
    await Promise.resolve();
    unnamed.placeholder = "Pickup";
    expect(validationMessage(unnamed)).toBe("Enter Pickup.");
    const step = document.createElement("input");
    step.type = "number";
    step.step = "2";
    step.value = "3";
    expect(validationMessage(step)).toBe("Enter a valid This field.");
    form.remove();
    unsubscribe();
    resetFormValidation();
    resetToasts();
  });
});
