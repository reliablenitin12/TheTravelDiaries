import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { prisma } from "../lib/prisma.js";
import { redis } from "../lib/redis.js";

const app = createApp();

afterEach(() => {
  vi.restoreAllMocks();
});

describe("dependency and persistence failures", () => {
  it("returns 500 when catalog queries fail", async () => {
    vi.spyOn(prisma.trip, "findMany").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/trips")).status).toBe(500);
    expect((await request(app).get("/api/v1/home")).status).toBe(500);

    vi.spyOn(prisma.tripCategory, "findMany").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/categories")).status).toBe(500);
    expect((await request(app).get("/api/v1/catalog/filters")).status).toBe(500);

    vi.spyOn(prisma.destination, "findMany").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/destinations")).status).toBe(500);
    vi.spyOn(prisma.destination, "findFirst").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/destinations/kashmir")).status).toBe(500);

    vi.spyOn(prisma.faq, "findMany").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/faqs")).status).toBe(500);
    vi.spyOn(prisma.review, "findMany").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/reviews")).status).toBe(500);
    vi.spyOn(prisma.blog, "findMany").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/blogs")).status).toBe(500);
    vi.spyOn(prisma.blog, "findFirst").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/blogs/packing")).status).toBe(500);
    vi.spyOn(prisma.websiteContent, "findUnique").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/pages/terms")).status).toBe(500);
    vi.spyOn(prisma.businessSetting, "findMany").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/settings/public")).status).toBe(500);
    vi.spyOn(prisma.enquiry, "create").mockRejectedValue(new Error("db"));
    expect(
      (
        await request(app).post("/api/v1/enquiries").send({
          type: "CONTACT",
          name: "Asha Rao",
          email: "asha@example.com",
          phone: "9876543210",
        })
      ).status,
    ).toBe(500);
    vi.spyOn(prisma.newsletterSubscriber, "upsert").mockRejectedValue(new Error("db"));
    expect((await request(app).post("/api/v1/newsletter").send({ email: "news@example.com" })).status).toBe(500);
  });

  it("returns 500 when trip detail or departures fail", async () => {
    vi.spyOn(prisma.trip, "findFirst").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/trips/kashmir-winter-journey")).status).toBe(500);
    expect((await request(app).get("/api/v1/trips/kashmir-winter-journey/departures")).status).toBe(500);
  });

  it("rate limits repeated register attempts in production and leaves provider checks open", async () => {
    const previous = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    const limited = createApp();
    process.env.NODE_ENV = previous;

    expect((await request(limited).get("/api/v1/auth/providers")).status).toBe(200);
    let lastStatus = 0;
    for (let attempt = 0; attempt < 31; attempt += 1) {
      lastStatus = (await request(limited).post("/api/v1/auth/register").send({ email: "bad", password: "short" })).status;
    }
    expect(lastStatus).toBe(429);
    expect((await request(limited).get("/api/v1/auth/providers")).status).toBe(200);
  });

  it("marks ready as degraded when postgres or redis fail", async () => {
    vi.spyOn(prisma, "$queryRaw").mockRejectedValue(new Error("db"));
    Object.defineProperty(redis, "status", { configurable: true, value: "wait" });
    vi.spyOn(redis, "connect").mockRejectedValue(new Error("redis"));
    vi.spyOn(redis, "ping").mockRejectedValue(new Error("redis"));
    const ready = await request(app).get("/api/v1/ready");
    expect(ready.status).toBe(503);
    expect(ready.body.data.checks.postgres).toBe(false);
  });

  it("returns 500 for authenticated account failures and missing users", async () => {
    const email = `gone.${Date.now()}@example.com`;
    const created = await request(app).post("/api/v1/auth/register").send({
      fullName: "Gone Traveller",
      email,
      password: "TravelTest!23",
    });
    const token = created.body.data.token as string;
    await prisma.user.delete({ where: { email } });

    expect((await request(app).get("/api/v1/me").set("Authorization", `Bearer ${token}`)).status).toBe(404);
    expect((await request(app).get("/api/v1/auth/me").set("Authorization", `Bearer ${token}`)).status).toBe(404);

    const live = await request(app).post("/api/v1/auth/register").send({
      fullName: "Live Traveller",
      email: `live.${Date.now()}@example.com`,
      password: "TravelTest!23",
    });
    const liveToken = live.body.data.token as string;

    vi.spyOn(prisma.user, "findUnique").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/me").set("Authorization", `Bearer ${liveToken}`)).status).toBe(500);
    expect((await request(app).get("/api/v1/auth/me").set("Authorization", `Bearer ${liveToken}`)).status).toBe(500);
    expect((await request(app).post("/api/v1/auth/login").send({ email: "live@example.com", password: "TravelTest!23" })).status).toBe(500);

    vi.restoreAllMocks();
    vi.spyOn(prisma.user, "findUnique").mockRejectedValue(new Error("db"));
    expect(
      (
        await request(app).post("/api/v1/auth/register").send({
          fullName: "Fail Traveller",
          email: `fail.${Date.now()}@example.com`,
          password: "TravelTest!23",
        })
      ).status,
    ).toBe(500);

    vi.restoreAllMocks();
    vi.spyOn(prisma.user, "update").mockRejectedValue(new Error("db"));
    expect((await request(app).patch("/api/v1/me").set("Authorization", `Bearer ${liveToken}`).send({ fullName: "Live Traveller" })).status).toBe(500);

    vi.restoreAllMocks();
    vi.spyOn(prisma.booking, "findMany").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/me/bookings").set("Authorization", `Bearer ${liveToken}`)).status).toBe(500);
    vi.spyOn(prisma.booking, "findFirst").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/me/bookings/abc").set("Authorization", `Bearer ${liveToken}`)).status).toBe(500);
    expect((await request(app).post("/api/v1/bookings/abc/pay-advance").set("Authorization", `Bearer ${liveToken}`).send({ provider: "phonepe", upiReference: "UPI123456" })).status).toBe(500);
    expect((await request(app).get("/api/v1/bookings/abc/payment").set("Authorization", `Bearer ${liveToken}`)).status).toBe(500);
    expect((await request(app).post("/api/v1/bookings/abc/coupon").set("Authorization", `Bearer ${liveToken}`).send({ code: "TTD500" })).status).toBe(500);
    expect((await request(app).post("/api/v1/me/bookings/abc/cancel").set("Authorization", `Bearer ${liveToken}`)).status).toBe(500);

    vi.restoreAllMocks();
    vi.spyOn(prisma.wishlist, "findMany").mockRejectedValue(new Error("db"));
    expect((await request(app).get("/api/v1/me/wishlist").set("Authorization", `Bearer ${liveToken}`)).status).toBe(500);
    vi.spyOn(prisma.wishlist, "upsert").mockRejectedValue(new Error("db"));
    expect(
      (
        await request(app)
          .post("/api/v1/me/wishlist")
          .set("Authorization", `Bearer ${liveToken}`)
          .send({ tripId: "11111111-1111-4111-8111-111111111111" })
      ).status,
    ).toBe(500);
    vi.spyOn(prisma.wishlist, "deleteMany").mockRejectedValue(new Error("db"));
    expect((await request(app).delete("/api/v1/me/wishlist/trip").set("Authorization", `Bearer ${liveToken}`)).status).toBe(500);

    vi.restoreAllMocks();
    vi.spyOn(prisma.trip, "findUnique").mockRejectedValue(new Error("db"));
    expect(
      (
        await request(app).post("/api/v1/bookings/quote").send({
          tripId: "11111111-1111-4111-8111-111111111111",
          batchId: "22222222-2222-4222-8222-222222222222",
          occupancy: "Triple",
          travellerCount: 1,
        })
      ).status,
    ).toBe(500);
    vi.spyOn(prisma, "$transaction").mockRejectedValue(new Error("db"));
    expect(
      (
        await request(app)
          .post("/api/v1/bookings")
          .set("Authorization", `Bearer ${liveToken}`)
          .send({
            tripId: "11111111-1111-4111-8111-111111111111",
            batchId: "22222222-2222-4222-8222-222222222222",
            occupancy: "Triple",
            travellers: [{ fullName: "Live Traveller" }],
          })
      ).status,
    ).toBe(500);
  });
});
