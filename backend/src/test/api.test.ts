import argon2 from "argon2";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { prisma } from "../lib/prisma.js";
import { redis } from "../lib/redis.js";
import { clearTestCatalog, ensureTestCatalog } from "./catalogFixture.js";

const app = createApp();
const stamp = Date.now();
const email = `cover.${stamp}@example.com`;
const phone = `98${String(stamp).slice(-8)}`;
const password = "TravelTest!23";

let token = "";
let tripId = "";
let batchId = "";
let bookingId = "";
let otherToken = "";

async function auth(path: string) {
  return request(app).get(path).set("Authorization", `Bearer ${token}`);
}

describe("public catalog and content", () => {
  beforeAll(async () => {
    await ensureTestCatalog();
  });

  it("returns health, ready, settings, home, and catalog lists", async () => {
    const health = await request(app).get("/api/v1/health");
    expect(health.status).toBe(200);
    expect(health.body.data.status).toBe("ok");

    const ready = await request(app).get("/api/v1/ready");
    expect([200, 503]).toContain(ready.status);

    const settings = await request(app).get("/api/v1/settings/public");
    expect(settings.body.data.brandName).toBe("The Travel Diaries");

    const home = await request(app).get("/api/v1/home");
    expect(home.status).toBe(200);
    expect(home.body.data.featured.length).toBeGreaterThan(0);

    const trips = await request(app).get("/api/v1/trips");
    expect(trips.body.data.length).toBeGreaterThan(0);
    tripId = trips.body.data[0].id;

    const destinations = await request(app).get("/api/v1/destinations");
    expect(destinations.body.meta.total).toBeGreaterThan(0);
    expect(Array.isArray(destinations.body.data[0].images)).toBe(true);

    expect((await request(app).get("/api/v1/categories")).status).toBe(200);
    const filters = await request(app).get("/api/v1/catalog/filters");
    expect(filters.status).toBe(200);
    expect(filters.body.data.categories.length).toBeGreaterThan(0);
    expect(filters.body.data.durations.length).toBeGreaterThan(0);
    expect(home.body.data.categoryRows.length).toBeGreaterThan(0);
    expect((await request(app).get("/api/v1/faqs")).status).toBe(200);
    expect((await request(app).get("/api/v1/reviews")).status).toBe(200);
    expect((await request(app).get("/api/v1/blogs")).status).toBe(200);
  });

  it("filters trips and returns 400 for invalid filters", async () => {
    const search = await request(app).get("/api/v1/trips").query({ q: "Kashmir", sort: "price" });
    expect(search.status).toBe(200);
    expect(search.body.data.some((trip: { slug: string }) => trip.slug.includes("kashmir"))).toBe(true);

    const filtered = await request(app).get("/api/v1/trips").query({
      destination: "kashmir",
      category: "backpacking",
      scope: "DOMESTIC",
      featured: "true",
      maxPrice: 4000000,
      minPrice: 100000,
      duration: 6,
      availability: "true",
      month: 12,
      page: 1,
      pageSize: 12,
      type: "group-departure",
      sort: "upcoming",
    });
    expect(filtered.status).toBe(200);

    const invalid = await request(app).get("/api/v1/trips").query({ month: 13, scope: "MARS" });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns trip detail, departures, destination, blog, and page or 404", async () => {
    const detail = await request(app).get("/api/v1/trips/kashmir-winter-journey");
    expect(detail.status).toBe(200);
    expect(detail.body.data.itinerary.length).toBeGreaterThan(0);
    expect(detail.body.data.advancePerPersonPaise).toBe(100);
    tripId = detail.body.data.id;
    const openBatch = await prisma.departureBatch.create({
      data: {
        tripId,
        startDate: new Date("2027-06-01T04:00:00.000Z"),
        endDate: new Date("2027-06-06T04:00:00.000Z"),
        pickupLocation: "Srinagar",
        capacity: 20,
        seatsAvailable: 20,
        status: "OPEN",
      },
    });
    batchId = openBatch.id;

    const departures = await request(app).get("/api/v1/trips/kashmir-winter-journey/departures");
    expect(departures.body.data.length).toBeGreaterThan(0);

    expect((await request(app).get("/api/v1/trips/missing-trip")).status).toBe(404);
    expect((await request(app).get("/api/v1/trips/missing-trip/departures")).status).toBe(404);

    const destination = await request(app).get("/api/v1/destinations/kashmir");
    expect(destination.status).toBe(200);
    expect((await request(app).get("/api/v1/destinations/atlantis")).status).toBe(404);

    const blogs = await request(app).get("/api/v1/blogs");
    const blog = await request(app).get(`/api/v1/blogs/${blogs.body.data[0].slug}`);
    expect(blog.status).toBe(200);
    expect((await request(app).get("/api/v1/blogs/missing-story")).status).toBe(404);

    expect((await request(app).get("/api/v1/pages/cancellation-policy")).status).toBe(200);
    expect((await request(app).get("/api/v1/pages/missing-page")).status).toBe(404);
    expect((await request(app).get("/api/v1/does-not-exist")).status).toBe(404);
  });

  it("accepts enquiries and newsletter, and rejects invalid payloads", async () => {
    const enquiry = await request(app).post("/api/v1/enquiries").send({
      type: "CUSTOM",
      name: "Asha Rao",
      email: `asha.${stamp}@example.com`,
      phone: "9876500001",
      destination: "Ladakh",
      message: "Need a private trip",
      payload: { travellers: "4" },
    });
    expect(enquiry.status).toBe(201);

    expect((await request(app).post("/api/v1/enquiries").send({ type: "CONTACT", name: "A" })).status).toBe(400);

    const newsletter = await request(app).post("/api/v1/newsletter").send({ email: `news.${stamp}@example.com` });
    expect(newsletter.status).toBe(201);
    const again = await request(app).post("/api/v1/newsletter").send({ email: `news.${stamp}@example.com` });
    expect(again.status).toBe(201);
    expect((await request(app).post("/api/v1/newsletter").send({ email: "bad" })).status).toBe(400);
  });
});

describe("auth, booking, and account", () => {
  beforeAll(async () => {
    await prisma.coupon.upsert({
      where: { code: "TTD500" },
      update: { isActive: true, amountOffPaise: 50000, percentOff: null, maxRedemptions: null, startsAt: null, endsAt: null },
      create: { code: "TTD500", amountOffPaise: 50000, isActive: true, description: "₹500 off" },
    });
    await prisma.coupon.upsert({
      where: { code: "OLD500" },
      update: { isActive: true, endsAt: new Date("2020-01-01"), amountOffPaise: 10000 },
      create: { code: "OLD500", amountOffPaise: 10000, isActive: true, endsAt: new Date("2020-01-01") },
    });
    await prisma.coupon.upsert({
      where: { code: "SOON500" },
      update: { isActive: true, startsAt: new Date("2099-01-01"), amountOffPaise: 10000 },
      create: { code: "SOON500", amountOffPaise: 10000, isActive: true, startsAt: new Date("2099-01-01") },
    });
    await prisma.coupon.upsert({
      where: { code: "OFF10" },
      update: { isActive: true, percentOff: 10, amountOffPaise: null },
      create: { code: "OFF10", percentOff: 10, isActive: true },
    });
    await prisma.coupon.upsert({
      where: { code: "USED1" },
      update: { isActive: true, amountOffPaise: 10000, maxRedemptions: 1, redeemedCount: 1 },
      create: { code: "USED1", amountOffPaise: 10000, isActive: true, maxRedemptions: 1, redeemedCount: 1 },
    });
    await prisma.coupon.upsert({
      where: { code: "DEAD500" },
      update: { isActive: false, amountOffPaise: 10000 },
      create: { code: "DEAD500", amountOffPaise: 10000, isActive: false },
    });
  });

  it("registers, rejects duplicates, logs in, and blocks inactive users", async () => {
    const created = await request(app).post("/api/v1/auth/register").send({
      fullName: "Cover Traveller",
      email,
      phone,
      password,
    });
    expect(created.status).toBe(201);
    token = created.body.data.token;
    expect(created.body.data.user.id).toBeTruthy();

    expect((await request(app).post("/api/v1/auth/register").send({ email, password, fullName: "Cover Traveller" })).status).toBe(409);
    expect(
      (
        await request(app).post("/api/v1/auth/register").send({
          fullName: "Other Traveller",
          email: `other.${stamp}@example.com`,
          phone,
          password,
        })
      ).status,
    ).toBe(409);
    expect((await request(app).post("/api/v1/auth/register").send({ email: `nofull.${stamp}@example.com`, password })).status).toBe(400);
    expect((await request(app).post("/api/v1/auth/register").send({ email: "bad", password: "short" })).status).toBe(400);

    const login = await request(app).post("/api/v1/auth/login").send({ email, password });
    expect(login.status).toBe(200);
    expect((await request(app).post("/api/v1/auth/login").send({ email, password: "WrongPass!23" })).status).toBe(401);
    expect((await request(app).post("/api/v1/auth/login").send({ email: "missing@example.com", password })).status).toBe(401);

    const blockedEmail = `blocked.${stamp}@example.com`;
    await prisma.user.create({
      data: {
        email: blockedEmail,
        fullName: "Blocked User",
        passwordHash: await argon2.hash(password),
        status: "BLOCKED",
      },
    });
    expect((await request(app).post("/api/v1/auth/login").send({ email: blockedEmail, password })).status).toBe(403);

    const me = await request(app).get("/api/v1/auth/me").set("Authorization", `Bearer ${token}`);
    expect(me.body.data.email).toBe(email);
    expect((await request(app).get("/api/v1/auth/me")).status).toBe(401);
    expect((await request(app).get("/api/v1/auth/me").set("Authorization", "Bearer invalid")).status).toBe(401);
  });

  it("quotes, books, applies coupons, pays, and handles booking edge cases", async () => {
    const quote = await request(app).post("/api/v1/bookings/quote").send({
      tripId,
      batchId,
      occupancy: "Double",
      travellerCount: 1,
    });
    expect(quote.status).toBe(200);
    expect(quote.body.data.unitPricePaise).toBeGreaterThan(0);
    expect(quote.body.data.advancePaise).toBe(100);

    expect(
      (
        await request(app).post("/api/v1/bookings/quote").send({
          tripId,
          batchId: "00000000-0000-4000-8000-000000000000",
          occupancy: "Triple",
          travellerCount: 1,
        })
      ).status,
    ).toBe(404);

    const soldOutBatch = await prisma.departureBatch.create({
      data: {
        tripId,
        startDate: new Date("2027-04-01T04:00:00.000Z"),
        endDate: new Date("2027-04-06T04:00:00.000Z"),
        pickupLocation: "Srinagar",
        capacity: 2,
        seatsAvailable: 0,
        status: "SOLD_OUT",
      },
    });
    expect(
      (
        await request(app).post("/api/v1/bookings/quote").send({
          tripId,
          batchId: soldOutBatch.id,
          occupancy: "Triple",
          travellerCount: 1,
        })
      ).status,
    ).toBe(409);

    expect((await request(app).post("/api/v1/bookings").send({ tripId, batchId, occupancy: "Triple", travellers: [{ fullName: "Cover Traveller" }] })).status).toBe(401);
    expect(
      (
        await request(app)
          .post("/api/v1/bookings")
          .set("Authorization", `Bearer ${token}`)
          .send({ tripId, batchId, occupancy: "Triple", travellers: [{ fullName: "A", phone: "123" }] })
      ).status,
    ).toBe(400);

    const booking = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        tripId,
        batchId,
        occupancy: "Triple",
        travellers: [{ fullName: "Cover Traveller", phone }],
      });
    expect(booking.status).toBe(201);
    expect(booking.body.data.payableNowPaise).toBe(100);
    bookingId = booking.body.data.id;

    expect(
      (
        await request(app)
          .post("/api/v1/bookings")
          .set("Authorization", `Bearer ${token}`)
          .send({
            tripId,
            batchId: soldOutBatch.id,
            occupancy: "Triple",
            travellers: [{ fullName: "Cover Traveller" }],
          })
      ).status,
    ).toBe(409);

    expect(
      (
        await request(app)
          .post("/api/v1/bookings")
          .set("Authorization", `Bearer ${token}`)
          .send({
            tripId: "00000000-0000-4000-8000-000000000000",
            batchId,
            occupancy: "Triple",
            travellers: [{ fullName: "Cover Traveller" }],
          })
      ).status,
    ).toBe(404);

    expect((await request(app).post(`/api/v1/bookings/${bookingId}/coupon`).set("Authorization", `Bearer ${token}`).send({ code: "NOPE" })).status).toBe(404);
    expect((await request(app).post(`/api/v1/bookings/${bookingId}/coupon`).set("Authorization", `Bearer ${token}`).send({ code: "DEAD500" })).status).toBe(404);
    expect((await request(app).post(`/api/v1/bookings/${bookingId}/coupon`).set("Authorization", `Bearer ${token}`).send({ code: "OLD500" })).status).toBe(409);
    expect((await request(app).post(`/api/v1/bookings/${bookingId}/coupon`).set("Authorization", `Bearer ${token}`).send({ code: "SOON500" })).status).toBe(409);
    expect((await request(app).post(`/api/v1/bookings/${bookingId}/coupon`).set("Authorization", `Bearer ${token}`).send({ code: "USED1" })).status).toBe(409);
    expect((await request(app).post(`/api/v1/bookings/${bookingId}/coupon`).set("Authorization", `Bearer ${token}`).send({ code: "OFF10" })).status).toBe(200);
    const coupon = await request(app).post(`/api/v1/bookings/${bookingId}/coupon`).set("Authorization", `Bearer ${token}`).send({ code: "ttd500" });
    expect(coupon.status).toBe(200);
    expect(coupon.body.data.discountPaise).toBe(50000);
    expect((await request(app).post(`/api/v1/bookings/${bookingId}/coupon`).set("Authorization", `Bearer ${token}`).send({ code: "TTD500" })).status).toBe(200);
    expect((await request(app).post("/api/v1/bookings/missing/coupon").set("Authorization", `Bearer ${token}`).send({ code: "TTD500" })).status).toBe(404);

    expect((await request(app).get(`/api/v1/bookings/${bookingId}/payment`)).status).toBe(401);
    const checkout = await request(app).get(`/api/v1/bookings/${bookingId}/payment`).set("Authorization", `Bearer ${token}`);
    expect(checkout.status).toBe(200);
    expect(checkout.body.data.amountPaise).toBe(100);
    expect(checkout.body.data.intents.phonepe).toContain("phonepe://pay");
    expect(checkout.body.data.intents.upi).toContain("upi://pay");
    expect((await request(app).post(`/api/v1/bookings/${bookingId}/pay-advance`).set("Authorization", `Bearer ${token}`).send({ provider: "phonepe" })).status).toBe(400);
    await prisma.businessSetting.update({ where: { key: "upiId" }, data: { value: "" } });
    expect((await request(app).get(`/api/v1/bookings/${bookingId}/payment`).set("Authorization", `Bearer ${token}`)).body.data.intents).toBeNull();
    expect(
      (await request(app).post(`/api/v1/bookings/${bookingId}/pay-advance`).set("Authorization", `Bearer ${token}`).send({ provider: "phonepe", upiReference: `WAIT${stamp}` })).status,
    ).toBe(409);
    await prisma.businessSetting.update({ where: { key: "upiId" }, data: { value: "testdiaries@upi" } });
    const paid = await request(app)
      .post(`/api/v1/bookings/${bookingId}/pay-advance`)
      .set("Authorization", `Bearer ${token}`)
      .send({ provider: "phonepe", upiReference: `UPI${stamp}`, amountPaise: 100 });
    expect(paid.body.data.status).toBe("PENDING_PAYMENT");
    expect(paid.body.data.payments[0].status).toBe("PENDING");
    expect((await request(app).post(`/api/v1/bookings/${bookingId}/pay-advance`).set("Authorization", `Bearer ${token}`).send({ provider: "phonepe", upiReference: `UPI${stamp}` })).body.data.status).toBe("PENDING_PAYMENT");
    expect((await request(app).post(`/api/v1/bookings/${bookingId}/pay-advance`).set("Authorization", `Bearer ${token}`).send({ provider: "phonepe", upiReference: `NEXT${stamp}` })).status).toBe(409);
    expect((await request(app).post(`/api/v1/bookings/${bookingId}/coupon`).set("Authorization", `Bearer ${token}`).send({ code: "TTD500" })).status).toBe(409);
    await prisma.seatHold.update({ where: { bookingId }, data: { expiresAt: new Date("2020-01-01") } });
    expect((await request(app).get(`/api/v1/bookings/${bookingId}/payment`).set("Authorization", `Bearer ${token}`)).body.data.booking.status).toBe("PENDING_PAYMENT");
    const pendingPayment = await prisma.payment.findFirstOrThrow({ where: { bookingId, providerPaymentId: `UPI${stamp}` } });
    await prisma.payment.update({ where: { id: pendingPayment.id }, data: { status: "CAPTURED" } });
    await prisma.booking.update({ where: { id: bookingId }, data: { status: "CONFIRMED", amountPaidPaise: 100 } });
    await prisma.seatHold.deleteMany({ where: { bookingId } });
    const remaining = await request(app)
      .post(`/api/v1/bookings/${bookingId}/pay-advance`)
      .set("Authorization", `Bearer ${token}`)
      .send({ provider: "phonepe", upiReference: `REM${stamp}`, amountPaise: 50000 });
    expect(remaining.status).toBe(200);
    expect(remaining.body.data.payments.some((payment: { status: string }) => payment.status === "PENDING")).toBe(true);
    await prisma.payment.updateMany({ where: { bookingId, providerPaymentId: `REM${stamp}` }, data: { status: "FAILED" } });
    expect((await request(app).post(`/api/v1/bookings/${bookingId}/pay-advance`).set("Authorization", `Bearer ${token}`).send({ provider: "phonepe", upiReference: `BIG${stamp}`, amountPaise: 99999999 })).status).toBe(409);
    await prisma.booking.update({ where: { id: bookingId }, data: { status: "CANCELLED" } });
    expect((await request(app).post(`/api/v1/bookings/${bookingId}/pay-advance`).set("Authorization", `Bearer ${token}`).send({ provider: "phonepe", upiReference: `CAN${stamp}` })).status).toBe(409);
    const paidBooking = await prisma.booking.findUniqueOrThrow({ where: { id: bookingId } });
    await prisma.payment.create({ data: { bookingId, amountPaise: paidBooking.totalPaise, status: "CAPTURED", provider: "manual" } });
    await prisma.booking.update({ where: { id: bookingId }, data: { status: "CONFIRMED", amountPaidPaise: paidBooking.totalPaise } });
    expect((await request(app).post(`/api/v1/bookings/${bookingId}/pay-advance`).set("Authorization", `Bearer ${token}`).send({ provider: "phonepe", upiReference: `FULL${stamp}` })).status).toBe(409);
    await prisma.booking.update({ where: { id: bookingId }, data: { status: "CONFIRMED", amountPaidPaise: 100 } });
    expect((await request(app).post("/api/v1/bookings/missing/pay-advance").set("Authorization", `Bearer ${token}`).send({ provider: "upi", upiReference: "MISSING1" })).status).toBe(404);
    expect((await request(app).get("/api/v1/bookings/missing/payment").set("Authorization", `Bearer ${token}`)).status).toBe(404);

    const second = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({ tripId, batchId, occupancy: "Triple", travellers: [{ fullName: "Second Guest" }] });
    expect(second.status).toBe(201);
    expect(
      (
        await request(app)
          .post(`/api/v1/bookings/${second.body.data.id}/pay-advance`)
          .set("Authorization", `Bearer ${token}`)
          .send({ provider: "phonepe", upiReference: `UPI${stamp}` })
      ).status,
    ).toBe(409);
    await prisma.seatHold.update({ where: { bookingId: second.body.data.id }, data: { expiresAt: new Date("2020-01-01") } });
    expect(
      (
        await request(app)
          .post(`/api/v1/bookings/${second.body.data.id}/pay-advance`)
          .set("Authorization", `Bearer ${token}`)
          .send({ provider: "upi", upiReference: `EXP${stamp}` })
      ).status,
    ).toBe(409);

    const mine = await auth("/api/v1/me/bookings");
    expect(mine.body.data.length).toBeGreaterThan(0);
    const one = await auth(`/api/v1/me/bookings/${bookingId}`);
    expect(one.status).toBe(200);
    expect((await auth("/api/v1/me/bookings/missing")).status).toBe(404);
  });

  it("updates profile, wishlist, and cancellation rules", async () => {
    const profile = await request(app).patch("/api/v1/me").set("Authorization", `Bearer ${token}`).send({ fullName: "Cover Traveller Updated" });
    expect(profile.body.data.fullName).toBe("Cover Traveller Updated");
    expect((await auth("/api/v1/me")).body.data.fullName).toBe("Cover Traveller Updated");

    const other = await request(app).post("/api/v1/auth/register").send({
      fullName: "Second Traveller",
      email: `second.${stamp}@example.com`,
      password,
    });
    otherToken = other.body.data.token;
    expect(
      (await request(app).patch("/api/v1/me").set("Authorization", `Bearer ${otherToken}`).send({ phone })).status,
    ).toBe(409);

    await request(app).post("/api/v1/me/wishlist").set("Authorization", `Bearer ${token}`).send({ tripId });
    const wishlist = await auth("/api/v1/me/wishlist");
    expect(wishlist.body.data.length).toBeGreaterThan(0);
    expect((await request(app).post("/api/v1/me/wishlist").set("Authorization", `Bearer ${token}`).send({ tripId: "bad" })).status).toBe(400);
    expect((await request(app).delete(`/api/v1/me/wishlist/${tripId}`).set("Authorization", `Bearer ${token}`)).status).toBe(200);

    const cancelPaid = await request(app).post(`/api/v1/me/bookings/${bookingId}/cancel`).set("Authorization", `Bearer ${token}`);
    expect(cancelPaid.body.data.status).toBe("CANCELLATION_REQUESTED");
    expect((await request(app).post(`/api/v1/me/bookings/${bookingId}/cancel`).set("Authorization", `Bearer ${token}`)).status).toBe(409);
    expect((await request(app).post("/api/v1/me/bookings/missing/cancel").set("Authorization", `Bearer ${token}`)).status).toBe(404);

    const pending = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        tripId,
        batchId,
        occupancy: "Quad",
        travellers: [{ fullName: "Cover Traveller" }],
      });
    const cancelled = await request(app)
      .post(`/api/v1/me/bookings/${pending.body.data.id}/cancel`)
      .set("Authorization", `Bearer ${token}`);
    expect(cancelled.body.data.status).toBe("CANCELLED");

    const lastSeat = await prisma.departureBatch.create({
      data: {
        tripId,
        startDate: new Date("2027-05-01T04:00:00.000Z"),
        endDate: new Date("2027-05-06T04:00:00.000Z"),
        pickupLocation: "Srinagar",
        capacity: 1,
        seatsAvailable: 1,
        status: "OPEN",
      },
    });
    const lastBooking = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({
        tripId,
        batchId: lastSeat.id,
        occupancy: "UnknownRoom",
        travellers: [{ fullName: "Cover Traveller" }],
      });
    expect(lastBooking.status).toBe(201);
    const reopened = await prisma.departureBatch.findUnique({ where: { id: lastSeat.id } });
    expect(reopened?.status).toBe("SOLD_OUT");
    await request(app).post(`/api/v1/me/bookings/${lastBooking.body.data.id}/cancel`).set("Authorization", `Bearer ${token}`);
    const restored = await prisma.departureBatch.findUnique({ where: { id: lastSeat.id } });
    expect(restored?.seatsAvailable).toBe(1);
    expect(restored?.status).toBe("FILLING_FAST");

    const expiredHold = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${token}`)
      .send({ tripId, batchId: lastSeat.id, occupancy: "Quad", travellers: [{ fullName: "Cover Traveller" }] });
    await prisma.seatHold.update({ where: { bookingId: expiredHold.body.data.id }, data: { expiresAt: new Date("2020-01-01") } });
    expect((await request(app).post(`/api/v1/me/bookings/${expiredHold.body.data.id}/cancel`).set("Authorization", `Bearer ${token}`)).status).toBe(409);
  });
});

afterAll(async () => {
  await clearTestCatalog();
  await prisma.$disconnect();
  redis.disconnect();
});
