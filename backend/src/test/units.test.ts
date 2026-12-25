import { Prisma } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { describe, expect, it, vi } from "vitest";
import { env } from "../config/env.js";
import { requireAuth } from "../middleware/auth.js";
import { errorHandler, notFoundHandler } from "../middleware/errorHandler.js";
import { serializeTripCard } from "../modules/trips/trips.routes.js";
import { fail, ok } from "../utils/apiResponse.js";
import { ZodError } from "zod";
import { decodeImagePayload, saveUploadedImage, uploadsDir } from "../lib/uploads.js";
import { CMS_DEFAULTS, publicSettingsFrom } from "../lib/cms.js";
import { advanceForTravellers, advancePerPersonPaise } from "../lib/advance.js";
import { awaitingPaise, capturedPaise, nextDuePaise, paymentSummary, remainingPaise, statusAfterVerifiedPayment } from "../lib/bookingPayments.js";
import { bookingHoldsSeats, expireUnpaidBookings, seatHoldExpiry, statusAfterSeatRestore } from "../lib/expireBookings.js";
import { isUpiId, rupeesFromPaise, upiIntents } from "../lib/upi.js";

function mockRes() {
  const res = {
    statusCode: 200,
    body: null as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };
  return res as unknown as Response & { statusCode: number; body: { success: boolean; error: { code: string } | null; data: unknown } };
}

describe("helpers and middleware", () => {
  it("serializes trip cards with and without reviews", () => {
    const base = {
      id: "1",
      title: "Trip",
      slug: "trip",
      summary: "Summary",
      durationNights: 5,
      durationDays: 6,
      pickupLocation: "Delhi",
      dropLocation: "Delhi",
      startingPricePaise: 100000,
      compareAtPricePaise: 120000,
      badge: "Bestseller",
      heroImageUrl: null,
      isFeatured: true,
      destination: { name: "Kashmir", slug: "kashmir", scope: "DOMESTIC", region: "North" },
      categories: [{ category: { name: "Backpacking", slug: "backpacking" } }],
      types: [{ type: { name: "Group", slug: "group-departure" } }],
      departures: [],
      reviews: [],
    };
    expect(serializeTripCard(base).rating).toBeNull();
    expect(serializeTripCard({ ...base, reviews: [{ rating: 5 }, { rating: 4 }] }).rating).toBe(4.5);
  });

  it("writes ok and fail envelopes", () => {
    const success = mockRes();
    ok(success, { id: 1 }, { total: 1 }, 201);
    expect(success.statusCode).toBe(201);
    const failure = mockRes();
    fail(failure, 418, "TEAPOT", "short");
    expect(failure.body.error?.code).toBe("TEAPOT");
  });

  it("handles validation, unique conflicts, unknown errors, and missing routes", () => {
    const res = mockRes();
    errorHandler(new ZodError([]), {} as Request, res, vi.fn() as NextFunction);
    expect(res.statusCode).toBe(400);

    const conflict = mockRes();
    errorHandler(
      new Prisma.PrismaClientKnownRequestError("dup", { code: "P2002", clientVersion: "6.19.0" }),
      {} as Request,
      conflict,
      vi.fn() as NextFunction,
    );
    expect(conflict.statusCode).toBe(409);

    const unknown = mockRes();
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    errorHandler(new Error("boom"), {} as Request, unknown, vi.fn() as NextFunction);
    expect(unknown.statusCode).toBe(500);
    spy.mockRestore();

    const missing = mockRes();
    notFoundHandler({} as Request, missing);
    expect(missing.statusCode).toBe(404);
  });

  it("requires a valid bearer token", () => {
    const req = { headers: {} } as Request;
    const res = mockRes();
    const next = vi.fn();
    requireAuth(req, res, next);
    expect(res.statusCode).toBe(401);

    const bad = { headers: { authorization: "Bearer nope" } } as Request;
    const badRes = mockRes();
    requireAuth(bad, badRes, next);
    expect(badRes.statusCode).toBe(401);

    const token = jwt.sign({ id: "user-1", email: "a@b.c" }, env.JWT_ACCESS_SECRET);
    const good = { headers: { authorization: `Bearer ${token}` } } as Request;
    const goodRes = mockRes();
    requireAuth(good, goodRes, next);
    expect(next).toHaveBeenCalled();
    expect(good.user?.id).toBe("user-1");
  });

  it("stores uploaded images and rejects invalid payloads", async () => {
    expect(decodeImagePayload("data:image/png;base64,aaaa")).toBeInstanceOf(Buffer);
    expect(uploadsDir()).toContain("uploads");
    const saved = saveUploadedImage("image/png", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==");
    expect(saved.url).toMatch(/^\/uploads\//);
    expect(() => saveUploadedImage("image/bmp", "aaaa")).toThrow(/JPG/);
    expect(() => saveUploadedImage("image/png", "")).toThrow(/empty/);
    expect(() => saveUploadedImage("image/png", Buffer.alloc(4 * 1024 * 1024 + 1).toString("base64"))).toThrow(/4 MB/);
    const previous = process.env.UPLOAD_DIR;
    process.env.UPLOAD_DIR = "/tmp/ttd-upload-coverage";
    expect(uploadsDir()).toBe("/tmp/ttd-upload-coverage");
    process.env.UPLOAD_DIR = previous;
    expect(publicSettingsFrom(CMS_DEFAULTS).brandName).toBe("The Travel Diaries");
    expect(publicSettingsFrom({ ...CMS_DEFAULTS, defaultAdvancePaise: "" }).defaultAdvancePaise).toBe(0);
    expect(advancePerPersonPaise(1899900)).toBe(100);
    expect(advanceForTravellers(1899900, 2)).toBe(200);
    expect(advancePerPersonPaise()).toBe(100);
    expect(isUpiId("9103369258@paytm")).toBe(true);
    expect(isUpiId("bad")).toBe(false);
    expect(rupeesFromPaise(100)).toBe("1.00");
    expect(upiIntents({ upiId: "owner@upi", payeeName: "The Travel Diaries", amountPaise: 100, bookingNumber: "TTD-1" }).phonepe).toContain("phonepe://pay");
    expect(upiIntents({ upiId: "owner@upi", payeeName: "The Travel Diaries", amountPaise: 100, bookingNumber: "TTD-1" }).phonepe).toContain("pa=owner@upi");
    expect(upiIntents({ upiId: "owner@upi", payeeName: "  ", amountPaise: 100, bookingNumber: "TTD-1" }).upi).toContain("The%20Travel%20Diaries");
    expect(seatHoldExpiry(new Date("2026-12-23T00:00:00.000Z")).toISOString()).toBe("2026-12-23T00:30:00.000Z");
    expect(statusAfterSeatRestore("SOLD_OUT", 1)).toBe("FILLING_FAST");
    expect(statusAfterSeatRestore("SOLD_OUT", 8)).toBe("OPEN");
    expect(statusAfterSeatRestore("OPEN", 8)).toBe("OPEN");
    expect(statusAfterSeatRestore("SOLD_OUT", 0)).toBe("SOLD_OUT");
    expect(bookingHoldsSeats("EXPIRED")).toBe(false);
    expect(bookingHoldsSeats("CONFIRMED")).toBe(true);
    expect(capturedPaise([{ amountPaise: 100, status: "CAPTURED" }, { amountPaise: 50, status: "PENDING" }])).toBe(100);
    expect(awaitingPaise([{ amountPaise: 100, status: "CAPTURED" }, { amountPaise: 50, status: "PENDING" }])).toBe(50);
    expect(remainingPaise(1000, 250)).toBe(750);
    expect(remainingPaise(100, 200)).toBe(0);
    expect(nextDuePaise({ payableNowPaise: 100, totalPaise: 1000, payments: [] })).toBe(100);
    expect(nextDuePaise({ payableNowPaise: 100, totalPaise: 1000, payments: [{ amountPaise: 100, status: "CAPTURED" }] })).toBe(900);
    expect(paymentSummary({ payableNowPaise: 100, totalPaise: 1000, payments: [{ amountPaise: 100, status: "PENDING" }] }).awaitingConfirmPaise).toBe(100);
    expect(statusAfterVerifiedPayment("PENDING_PAYMENT", 100, 100)).toBe("CONFIRMED");
    expect(statusAfterVerifiedPayment("PENDING_PAYMENT", 50, 100)).toBe("PARTIALLY_PAID");
    expect(statusAfterVerifiedPayment("CANCELLED", 100, 100)).toBe("CANCELLED");
    expect(statusAfterVerifiedPayment("PAYMENT_FAILED", 0, 100)).toBe("PENDING_PAYMENT");
    expect(statusAfterVerifiedPayment("PENDING_PAYMENT", 0, 100)).toBe("PENDING_PAYMENT");
    await expireUnpaidBookings();
  });
});
