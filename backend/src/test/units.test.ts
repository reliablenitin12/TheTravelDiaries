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

  it("stores uploaded images and rejects invalid payloads", () => {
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
    expect(publicSettingsFrom({ ...CMS_DEFAULTS, defaultAdvancePaise: "" }).defaultAdvancePaise).toBe(100000);
  });
});
