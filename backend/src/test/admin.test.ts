import argon2 from "argon2";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";
import { notifyAdmins } from "../lib/notifyAdmins.js";
import { prisma } from "../lib/prisma.js";
import { clearTestCatalog, ensureTestCatalog } from "./catalogFixture.js";

const app = createApp();
const stamp = Date.now();
const password = "TravelTest!23";

let adminToken = "";
let travellerToken = "";
let travellerId = "";
let destinationId = "";
let tripId = "";
let enquiryId = "";
let bookingId = "";
let notificationId = "";

async function admin(method: "get" | "post" | "patch" | "put" | "delete", path: string, body?: object) {
  const req = request(app)[method](path).set("Authorization", `Bearer ${adminToken}`);
  return body ? req.send(body) : req;
}

describe("super admin console", () => {
  beforeAll(async () => {
    await ensureTestCatalog();
    const role = await prisma.role.findUniqueOrThrow({ where: { name: "SUPER_ADMIN" } });
    const adminUser = await prisma.user.create({
      data: {
        email: `admin.${stamp}@example.com`,
        fullName: "Cover Admin",
        passwordHash: await argon2.hash(password),
        roles: { create: { roleId: role.id } },
      },
    });
    const traveller = await prisma.user.create({
      data: {
        email: `guest.${stamp}@example.com`,
        fullName: "Cover Guest",
        phone: `97${String(stamp).slice(-8)}`,
        passwordHash: await argon2.hash(password),
      },
    });
    travellerId = traveller.id;
    adminToken = (await request(app).post("/api/v1/auth/login").send({ email: adminUser.email, password })).body.data.token;
    travellerToken = (await request(app).post("/api/v1/auth/login").send({ email: traveller.email, password })).body.data.token;
  });

  afterAll(async () => {
    const role = await prisma.role.findUnique({ where: { name: "SUPER_ADMIN" } });
    const owner = await prisma.user.findUnique({ where: { email: "workwiththetraveldiaries@gmail.com" } });
    if (role && owner) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: owner.id, roleId: role.id } },
        update: {},
        create: { userId: owner.id, roleId: role.id },
      });
    }
    await clearTestCatalog();
    await prisma.$disconnect();
  });

  it("blocks guests and travellers from admin routes", async () => {
    expect((await request(app).get("/api/v1/admin/dashboard")).status).toBe(401);
    expect((await request(app).get("/api/v1/admin/dashboard").set("Authorization", `Bearer ${travellerToken}`)).status).toBe(403);
    const me = await request(app).get("/api/v1/auth/me").set("Authorization", `Bearer ${adminToken}`);
    expect(me.body.data.roles).toContain("SUPER_ADMIN");
  });

  it("lets Super Admin manage queries, alerts, bookings, catalog, and settings", async () => {
    const enquiry = await request(app).post("/api/v1/enquiries").send({
      type: "CONTACT",
      name: "Asha Rao",
      email: `asha.${stamp}@example.com`,
      phone: "9876543210",
      message: "Need a winter trip",
    });
    enquiryId = enquiry.body.data.id;
    await notifyAdmins("Manual ping", "Coverage notification");
    const roles = await prisma.userRole.findMany({ where: { role: { name: "SUPER_ADMIN" } } });
    await prisma.userRole.deleteMany({ where: { role: { name: "SUPER_ADMIN" } } });
    await notifyAdmins("Nobody home", "No Super Admin is active");
    for (const role of roles) {
      await prisma.userRole.create({ data: { userId: role.userId, roleId: role.roleId } });
    }

    expect((await admin("get", "/api/v1/admin/dashboard")).status).toBe(200);
    const enquiries = await admin("get", "/api/v1/admin/enquiries");
    expect(enquiries.body.data.length).toBeGreaterThan(0);
    expect((await admin("patch", `/api/v1/admin/enquiries/${enquiryId}`, { status: "IN_PROGRESS" })).status).toBe(200);

    const destination = await admin("post", "/api/v1/admin/destinations", {
      name: `Cover Hills ${stamp}`,
      scope: "DOMESTIC",
      summary: "A test hill destination",
      description: "Created by Super Admin coverage",
    });
    expect(destination.status).toBe(201);
    destinationId = destination.body.data.id;
    expect((await admin("get", "/api/v1/admin/destinations")).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/destinations/${destinationId}`, { summary: "Updated hills" })).status).toBe(200);
    const namedOnly = await admin("post", "/api/v1/admin/destinations", { name: `Name Only ${stamp}`, scope: "DOMESTIC" });
    expect(namedOnly.status).toBe(201);
    expect((await admin("delete", `/api/v1/admin/destinations/${namedOnly.body.data.id}`)).status).toBe(200);
    expect(
      (
        await admin("patch", `/api/v1/admin/destinations/${destinationId}`, {
          images: ["/places/manali.jpg", "/places/kasol.jpg"],
        })
      ).status,
    ).toBe(200);
    const withImages = await admin("post", "/api/v1/admin/destinations", {
      name: `Gallery Hills ${stamp}`,
      scope: "DOMESTIC",
      images: ["/places/spiti.jpg", "/places/auli.jpg"],
    });
    expect(withImages.status).toBe(201);
    expect(withImages.body.data.images).toHaveLength(2);
    expect((await admin("delete", `/api/v1/admin/destinations/${withImages.body.data.id}`)).status).toBe(200);
    expect(
      (
        await admin("post", "/api/v1/admin/destinations", {
          name: `Too Many Photos ${stamp}`,
          scope: "DOMESTIC",
          images: ["/1.jpg", "/2.jpg", "/3.jpg", "/4.jpg", "/5.jpg", "/6.jpg"],
        })
      ).status,
    ).toBe(400);

    const trip = await admin("post", "/api/v1/admin/trips", {
      destinationId,
      title: `Cover Trip ${stamp}`,
      summary: "Admin created trip",
      description: "Full itinerary coverage trip",
      durationNights: 3,
      durationDays: 4,
      startingPricePaise: 1500000,
      pickupLocation: "Delhi",
      status: "PUBLISHED",
    });
    expect(trip.status).toBe(201);
    tripId = trip.body.data.id;
    expect((await admin("get", "/api/v1/admin/trips")).status).toBe(200);
    expect((await admin("get", `/api/v1/admin/trips/${tripId}`)).status).toBe(200);
    expect((await admin("get", "/api/v1/admin/trips/missing-trip")).status).toBe(404);
    expect((await admin("patch", `/api/v1/admin/trips/${tripId}`, { badge: "New" })).status).toBe(200);
    expect(
      (
        await admin("put", `/api/v1/admin/trips/${tripId}/itinerary`, [
          { dayNumber: 1, title: "Arrive", description: "Meet the group in Delhi." },
          { dayNumber: 2, title: "Hills", description: "Drive into the hills." },
        ])
      ).status,
    ).toBe(200);
    expect(
      (
        await admin("put", `/api/v1/admin/trips/${tripId}/lists`, {
          inclusions: ["Stay"],
          exclusions: ["Lunch"],
          faqs: [{ question: "Solo?", answer: "Yes, join the group." }],
          images: ["/places/manali.jpg"],
        })
      ).status,
    ).toBe(200);
    expect(
      (await admin("put", `/api/v1/admin/trips/${tripId}/pricing`, [{ roomType: "Triple", adultPricePaise: 1500000 }, { roomType: "Unknown", adultPricePaise: 1 }]))
        .status,
    ).toBe(200);

    const departure = await admin("post", `/api/v1/admin/trips/${tripId}/departures`, {
      startDate: "2027-04-10T04:00:00.000Z",
      endDate: "2027-04-13T04:00:00.000Z",
      pickupLocation: "Delhi",
      capacity: 12,
    });
    expect(departure.status).toBe(201);
    expect((await admin("patch", `/api/v1/admin/departures/${departure.body.data.id}`, { status: "FILLING_FAST", seatsAvailable: 8 })).status).toBe(200);

    const quoteTrip = await prisma.trip.findUniqueOrThrow({
      where: { slug: "kashmir-winter-journey" },
      include: { departures: { where: { seatsAvailable: { gt: 0 } } } },
    });
    const booking = await request(app)
      .post("/api/v1/bookings")
      .set("Authorization", `Bearer ${travellerToken}`)
      .send({
        tripId: quoteTrip.id,
        batchId: quoteTrip.departures[0].id,
        occupancy: "Triple",
        travellers: [{ fullName: "Cover Guest" }],
      });
    bookingId = booking.body.data.id;
    expect((await admin("get", "/api/v1/admin/bookings")).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/bookings/${bookingId}`, { status: "CONFIRMED", note: "Paid offline" })).status).toBe(200);
    expect((await admin("post", `/api/v1/admin/bookings/${bookingId}/payments`, { amountPaise: 100000 })).status).toBe(409);
    expect((await admin("patch", "/api/v1/admin/bookings/missing", { status: "CANCELLED" })).status).toBe(404);
    expect((await admin("post", "/api/v1/admin/bookings/missing/payments", { amountPaise: 1000 })).status).toBe(404);
    expect((await admin("get", "/api/v1/admin/payments")).status).toBe(200);
    const waitingPay = await prisma.payment.create({
      data: { bookingId, amountPaise: 100, status: "PENDING", provider: "phonepe", providerPaymentId: `WAIT${stamp}` },
    });
    expect((await admin("post", `/api/v1/admin/payments/${waitingPay.id}/confirm`)).status).toBe(200);
    expect((await admin("post", `/api/v1/admin/payments/${waitingPay.id}/confirm`)).status).toBe(200);
    expect((await admin("post", "/api/v1/admin/payments/missing/confirm")).status).toBe(404);
    expect((await admin("post", `/api/v1/admin/payments/${waitingPay.id}/reject`)).status).toBe(409);
    const failedPay = await prisma.payment.create({
      data: { bookingId, amountPaise: 100, status: "FAILED", provider: "phonepe", providerPaymentId: `FAIL${stamp}` },
    });
    expect((await admin("post", `/api/v1/admin/payments/${failedPay.id}/confirm`)).status).toBe(409);
    const rejectedPay = await prisma.payment.create({
      data: { bookingId, amountPaise: 100, status: "PENDING", provider: "phonepe", providerPaymentId: `NOPE${stamp}` },
    });
    expect((await admin("post", `/api/v1/admin/payments/${rejectedPay.id}/reject`)).status).toBe(200);
    expect((await admin("post", "/api/v1/admin/payments/missing/reject")).status).toBe(404);
    expect((await admin("patch", `/api/v1/admin/bookings/${bookingId}`, { status: "CANCELLED" })).status).toBe(200);
    const closedPay = await prisma.payment.create({
      data: { bookingId, amountPaise: 100, status: "PENDING", provider: "phonepe", providerPaymentId: `CLOSED${stamp}` },
    });
    expect((await admin("post", `/api/v1/admin/payments/${closedPay.id}/confirm`)).status).toBe(409);
    expect((await admin("post", `/api/v1/admin/payments/${closedPay.id}/reject`)).status).toBe(200);

    const users = await admin("get", "/api/v1/admin/users");
    expect(users.body.data.length).toBeGreaterThan(0);
    expect((await admin("patch", `/api/v1/admin/users/${travellerId}`, { fullName: "Cover Guest Updated", status: "ACTIVE" })).status).toBe(200);
    const createdUser = await admin("post", "/api/v1/admin/users", {
      email: `staff.${stamp}@example.com`,
      fullName: "Staff User",
      password: "TravelTest!23",
      role: "SUPPORT_EXECUTIVE",
    });
    expect(createdUser.status).toBe(201);

    const note = await admin("post", "/api/v1/admin/notifications", {
      userId: travellerId,
      title: "Seat reminder",
      body: "Please complete the remaining payment.",
    });
    expect(note.status).toBe(201);
    notificationId = note.body.data.id;
    expect((await admin("get", "/api/v1/admin/notifications")).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/notifications/${notificationId}`, { isRead: true })).status).toBe(200);
    expect((await admin("post", "/api/v1/admin/notifications/read-all")).status).toBe(200);

    const review = await prisma.review.findFirst();
    if (review) {
      expect((await admin("get", "/api/v1/admin/reviews")).status).toBe(200);
      expect((await admin("patch", `/api/v1/admin/reviews/${review.id}`, { isPublished: true })).status).toBe(200);
    }

    const blog = await admin("post", "/api/v1/admin/blogs", {
      title: `Cover blog ${stamp}`,
      excerpt: "A short travel note",
      body: "Pack layers and keep the day bag light.",
    });
    expect(blog.status).toBe(201);
    expect((await admin("get", "/api/v1/admin/blogs")).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/blogs/${blog.body.data.id}`, { excerpt: "Updated note" })).status).toBe(200);

    const faq = await admin("post", "/api/v1/admin/faqs", { question: "Can Super Admin edit FAQs?", answer: "Yes, from the control room." });
    expect(faq.status).toBe(201);
    expect((await admin("get", "/api/v1/admin/faqs")).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/faqs/${faq.body.data.id}`, { answer: "Yes, immediately." })).status).toBe(200);

    expect((await admin("get", "/api/v1/admin/pages")).status).toBe(200);
    expect((await admin("put", "/api/v1/admin/pages/terms", { title: "Terms of booking", body: "Advance first, then the remaining amount." })).status).toBe(200);

    const coupon = await admin("post", "/api/v1/admin/coupons", { code: `TTD${stamp}`.slice(0, 12), amountOffPaise: 20000, description: "Cover coupon" });
    expect(coupon.status).toBe(201);
    expect((await admin("get", "/api/v1/admin/coupons")).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/coupons/${coupon.body.data.id}`, { isActive: false })).status).toBe(200);

    const subscriber = await prisma.newsletterSubscriber.create({ data: { email: `news.${stamp}@example.com` } });
    expect((await admin("get", "/api/v1/admin/newsletter")).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/newsletter/${subscriber.id}`)).status).toBe(200);

    const ticket = await admin("post", "/api/v1/admin/tickets", { subject: "Need invoice", message: "Please share the invoice." });
    expect(ticket.status).toBe(201);
    expect((await admin("get", "/api/v1/admin/tickets")).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/tickets/${ticket.body.data.id}`, { status: "RESOLVED", reply: "Invoice sent", note: "Closed internally" })).status).toBe(
      200,
    );

    const testimonial = await admin("post", "/api/v1/admin/testimonials", { authorName: "Asha", quote: "The group felt easy.", tripName: "Kashmir" });
    expect(testimonial.status).toBe(201);
    expect((await admin("get", "/api/v1/admin/testimonials")).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/testimonials/${testimonial.body.data.id}`, { isPublished: true })).status).toBe(200);

    const settings = await admin("get", "/api/v1/admin/settings");
    expect(settings.status).toBe(200);
    expect(settings.body.data.brandName).toBe("The Travel Diaries");
    expect((await admin("put", "/api/v1/admin/settings", { tagline: "Every Journey Has a Story. Let's Create Yours." })).status).toBe(200);
    expect((await admin("get", "/api/v1/admin/audit")).status).toBe(200);

    const category = await admin("post", "/api/v1/admin/categories", { name: `Weekend ${stamp}` });
    expect(category.status).toBe(201);
    expect((await admin("get", "/api/v1/admin/categories")).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/categories/${category.body.data.id}`, { name: `Weekend plus ${stamp}` })).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/trips/${tripId}`, { categoryIds: [category.body.data.id], compareAtPricePaise: 1800000, badge: "Bestseller" })).status).toBe(200);

    const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    const upload = await admin("post", "/api/v1/admin/uploads", { mimeType: "image/png", data: png, filename: "pixel.png" });
    expect(upload.status).toBe(201);
    expect((await admin("get", "/api/v1/admin/uploads")).status).toBe(200);
    expect((await request(app).get(upload.body.data.url)).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/users/${travellerId}`)).status).toBe(409);

    const payments = await admin("get", "/api/v1/admin/payments");
    if (payments.body.data[0]) {
      expect((await admin("patch", `/api/v1/admin/payments/${payments.body.data[0].id}`, { status: "CAPTURED" })).status).toBe(409);
    }
    const extraPayment = await prisma.payment.create({
      data: { bookingId, amountPaise: 1000, status: "FAILED", provider: "manual" },
    });
    expect((await admin("delete", `/api/v1/admin/payments/${extraPayment.id}`)).status).toBe(409);
    expect((await admin("patch", "/api/v1/admin/payments/missing", { status: "CAPTURED" })).status).toBe(404);
    expect((await admin("delete", "/api/v1/admin/payments/missing")).status).toBe(404);
    expect((await admin("post", "/api/v1/admin/uploads", { mimeType: "image/png", data: "!!!!!!!!" })).status).toBe(400);

    const createdReview = await admin("post", "/api/v1/admin/reviews", {
      userId: travellerId,
      tripId,
      rating: 5,
      body: "Admin created review",
    });
    expect(createdReview.status).toBe(201);
    expect((await admin("patch", `/api/v1/admin/reviews/${createdReview.body.data.id}`, { rating: 4, body: "Updated review" })).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/reviews/${createdReview.body.data.id}`)).status).toBe(200);

    expect((await admin("patch", `/api/v1/admin/coupons/${coupon.body.data.id}`, { amountOffPaise: 15000, percentOff: null, description: "Updated coupon", startsAt: "2026-12-01", endsAt: "2027-01-01", code: "TTDNEW" })).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/coupons/${coupon.body.data.id}`, { startsAt: null, endsAt: null })).status).toBe(200);
    const dated = await admin("post", "/api/v1/admin/coupons", { code: `DT${stamp}`.slice(0, 10), percentOff: 10, startsAt: "2026-12-01", endsAt: "2027-01-01" });
    expect(dated.status).toBe(201);
    expect((await admin("delete", `/api/v1/admin/coupons/${dated.body.data.id}`)).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/users/${createdUser.body.data.id}`, { role: "SUPPORT_EXECUTIVE" })).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/users/${createdUser.body.data.id}`, { role: null })).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/users/${createdUser.body.data.id}`)).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/uploads/${upload.body.data.id}`)).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/categories/${category.body.data.id}`)).status).toBe(200);

    const banner = await admin("post", "/api/v1/admin/banners", { title: "Winter offer", imageUrl: "/places/manali.jpg", subtitle: "Snow trips" });
    expect(banner.status).toBe(201);
    expect((await admin("get", "/api/v1/admin/banners")).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/banners/${banner.body.data.id}`, { isEnabled: false, sortOrder: 2 })).status).toBe(200);
    expect((await request(app).get("/api/v1/home")).body.data.banners).toEqual(expect.any(Array));
    expect((await admin("delete", `/api/v1/admin/banners/${banner.body.data.id}`)).status).toBe(200);

    const section = await admin("post", "/api/v1/admin/sections", { key: `why-${stamp}`, title: "Why us", body: "Small groups" });
    expect(section.status).toBe(201);
    expect((await admin("get", "/api/v1/admin/sections")).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/sections/${section.body.data.id}`, { title: "Why travel", body: "Clear prices", isEnabled: true })).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/sections/${section.body.data.id}`)).status).toBe(200);

    const tripType = await admin("post", "/api/v1/admin/trip-types", { name: `Trek ${stamp}` });
    expect(tripType.status).toBe(201);
    expect((await admin("get", "/api/v1/admin/trip-types")).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/trip-types/${tripType.body.data.id}`, { name: `Trek plus ${stamp}` })).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/trips/${tripId}`, { typeIds: [tripType.body.data.id] })).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/trip-types/${tripType.body.data.id}`)).status).toBe(200);

    expect((await admin("patch", `/api/v1/admin/bookings/${bookingId}`, { travellers: [{ fullName: "Asha Rao", email: "asha@example.com" }] })).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/bookings/${bookingId}`, {})).status).toBe(400);
    const bookingPayment = await prisma.payment.findFirst({ where: { bookingId } });
    if (bookingPayment) {
      const refund = await admin("post", "/api/v1/admin/refunds", {
        bookingId,
        paymentId: bookingPayment.id,
        amountPaise: 1000,
        reason: "Guest asked",
      });
      expect(refund.status).toBe(201);
      expect((await admin("get", "/api/v1/admin/refunds")).status).toBe(200);
      expect((await admin("patch", `/api/v1/admin/refunds/${refund.body.data.id}`, { status: "COMPLETED" })).status).toBe(200);
      expect((await admin("delete", `/api/v1/admin/refunds/${refund.body.data.id}`)).status).toBe(200);
    }
    await prisma.wishlist.upsert({
      where: { userId_tripId: { userId: travellerId, tripId } },
      update: {},
      create: { userId: travellerId, tripId },
    });
    expect((await admin("get", "/api/v1/admin/wishlists")).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/wishlists/${travellerId}/${tripId}`)).status).toBe(200);
    const holdBatch = await prisma.departureBatch.findFirst({ where: { tripId } });
    if (holdBatch) {
      const hold = await prisma.seatHold.create({
        data: { bookingId, batchId: holdBatch.id, seats: 1, expiresAt: new Date("2027-01-01") },
      });
      expect((await admin("get", "/api/v1/admin/holds")).status).toBe(200);
      expect((await admin("delete", `/api/v1/admin/holds/${hold.id}`)).status).toBe(200);
    }

    expect((await admin("delete", `/api/v1/admin/notifications/${notificationId}`)).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/tickets/${ticket.body.data.id}`)).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/testimonials/${testimonial.body.data.id}`)).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/blogs/${blog.body.data.id}`)).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/faqs/${faq.body.data.id}`)).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/coupons/${coupon.body.data.id}`)).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/departures/${departure.body.data.id}`)).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/trips/${tripId}`)).status).toBe(200);
    expect((await admin("delete", `/api/v1/admin/destinations/${destinationId}`)).status).toBe(200);
    expect((await admin("delete", "/api/v1/admin/destinations/00000000-0000-4000-8000-000000000000")).status).toBe(404);
    expect((await admin("delete", `/api/v1/admin/enquiries/${enquiryId}`)).status).toBe(200);

    const published = await prisma.trip.findFirst({ where: { bookings: { some: {} } } });
    if (published) {
      const archived = await admin("delete", `/api/v1/admin/trips/${published.id}`);
      expect(archived.status).toBe(200);
      await prisma.trip.update({ where: { id: published.id }, data: { status: "PUBLISHED" } });
    }
    const cascadeDestination = await admin("post", "/api/v1/admin/destinations", {
      name: `Cascade Hills ${stamp}`,
      scope: "DOMESTIC",
    });
    const cascadeTrip = await admin("post", "/api/v1/admin/trips", {
      destinationId: cascadeDestination.body.data.id,
      title: `Cascade Trip ${stamp}`,
      summary: "Trip deleted with destination",
      description: "This trip should disappear with its destination",
      durationNights: 2,
      durationDays: 3,
      startingPricePaise: 1000000,
      status: "PUBLISHED",
    });
    expect(cascadeTrip.body.data.advancePerPersonPaise).toBe(100);
    const cascadeBatch = await prisma.departureBatch.create({
      data: {
        tripId: cascadeTrip.body.data.id,
        startDate: new Date("2027-07-01T04:00:00.000Z"),
        endDate: new Date("2027-07-03T04:00:00.000Z"),
        pickupLocation: "Delhi",
        capacity: 4,
        seatsAvailable: 3,
        status: "OPEN",
      },
    });
    const cascadeBooking = await prisma.booking.create({
      data: {
        bookingNumber: `TTDC${stamp}`,
        userId: travellerId,
        tripId: cascadeTrip.body.data.id,
        batchId: cascadeBatch.id,
        occupancy: "Triple",
        travellerCount: 1,
        subtotalPaise: 1000000,
        totalPaise: 1000000,
        payableNowPaise: 500000,
        status: "PENDING_PAYMENT",
        travellers: { create: { fullName: "Cascade Guest" } },
        history: { create: { toStatus: "PENDING_PAYMENT", note: "Cascade booking" } },
        payments: { create: { amountPaise: 500000, status: "CAPTURED", provider: "manual" } },
      },
    });
    await prisma.review.create({
      data: { userId: travellerId, tripId: cascadeTrip.body.data.id, rating: 5, body: "Cascade review", isPublished: true },
    });
    await prisma.wishlist.create({ data: { userId: travellerId, tripId: cascadeTrip.body.data.id } });
    await prisma.itineraryDay.create({
      data: { tripId: cascadeTrip.body.data.id, dayNumber: 1, title: "Arrive", description: "Meet the group." },
    });
    expect(cascadeBooking.id).toBeTruthy();
    expect((await admin("delete", `/api/v1/admin/destinations/${cascadeDestination.body.data.id}`)).status).toBe(200);
    expect(await prisma.trip.findUnique({ where: { id: cascadeTrip.body.data.id } })).toBeNull();
    expect(await prisma.destination.findUnique({ where: { id: cascadeDestination.body.data.id } })).toBeNull();
    const usedDeparture = await prisma.departureBatch.findFirst({ where: { bookings: { some: {} } } });
    if (usedDeparture) {
      expect((await admin("delete", `/api/v1/admin/departures/${usedDeparture.id}`)).status).toBe(409);
    }
  });

  it("covers remaining Super Admin branches and persistence failures", async () => {
    const destination = await admin("post", "/api/v1/admin/destinations", {
      name: `Slug Hills ${stamp}`,
      slug: `slug-hills-${stamp}`,
      scope: "INTERNATIONAL",
      summary: "Slug destination",
      description: "Created with an explicit slug",
      isPublished: false,
    });
    expect(destination.status).toBe(201);
    const trip = await admin("post", "/api/v1/admin/trips", {
      destinationId: destination.body.data.id,
      title: `Draft Trip ${stamp}`,
      slug: `draft-trip-${stamp}`,
      summary: "Draft summary",
      description: "Draft description",
      durationNights: 2,
      durationDays: 3,
      startingPricePaise: 900000,
      highlights: ["Lake"],
    });
    expect(trip.status).toBe(201);
    expect(trip.body.data.status).toBe("DRAFT");
    expect((await admin("put", `/api/v1/admin/trips/${trip.body.data.id}/lists`, {})).status).toBe(200);
    const departure = await admin("post", `/api/v1/admin/trips/${trip.body.data.id}/departures`, {
      startDate: "2027-05-01T04:00:00.000Z",
      endDate: "2027-05-03T04:00:00.000Z",
      pickupLocation: "Delhi",
      capacity: 10,
      seatsAvailable: 10,
      status: "OPEN",
    });
    expect(
      (
        await admin("patch", `/api/v1/admin/departures/${departure.body.data.id}`, {
          startDate: "2027-05-02T04:00:00.000Z",
          endDate: "2027-05-04T04:00:00.000Z",
        })
      ).status,
    ).toBe(200);

    const staff = await admin("post", "/api/v1/admin/users", {
      email: `plain.${stamp}@example.com`,
      fullName: "Plain Staff",
      password: "TravelTest!23",
    });
    expect(staff.status).toBe(201);
    expect((await admin("patch", `/api/v1/admin/users/${staff.body.data.id}`, { password: "TravelTest!99", phone: `96${String(stamp).slice(-8)}` })).status).toBe(200);

    const ticket = await admin("post", "/api/v1/admin/tickets", { subject: "Open ticket", message: "Need a callback", priority: "HIGH" });
    expect((await admin("patch", `/api/v1/admin/tickets/${ticket.body.data.id}`, { status: "IN_PROGRESS" })).status).toBe(200);

    const review = await prisma.review.create({
      data: {
        userId: travellerId,
        tripId: trip.body.data.id,
        rating: 4,
        body: "Temporary review for delete coverage.",
        isPublished: false,
      },
    });
    expect((await admin("delete", `/api/v1/admin/reviews/${review.id}`)).status).toBe(200);

    const batch = await prisma.departureBatch.create({
      data: {
        tripId: trip.body.data.id,
        startDate: new Date("2027-06-01T04:00:00.000Z"),
        endDate: new Date("2027-06-03T04:00:00.000Z"),
        pickupLocation: "Delhi",
        capacity: 1,
        seatsAvailable: 0,
        status: "SOLD_OUT",
      },
    });
    const booking = await prisma.booking.create({
      data: {
        bookingNumber: `TTD${stamp}`,
        userId: travellerId,
        tripId: trip.body.data.id,
        batchId: batch.id,
        occupancy: "Triple",
        travellerCount: 1,
        subtotalPaise: 900000,
        totalPaise: 900000,
        payableNowPaise: 100000,
        status: "PENDING_PAYMENT",
      },
    });
    const fullPay = await prisma.payment.create({
      data: { bookingId: booking.id, amountPaise: 900000, status: "PENDING", provider: "phonepe", providerPaymentId: `FULL${stamp}` },
    });
    expect((await admin("post", `/api/v1/admin/bookings/${booking.id}/payments`, { amountPaise: 900000, note: "Paid in full" })).status).toBe(409);
    expect((await admin("post", `/api/v1/admin/payments/${fullPay.id}/confirm`)).body.data.status).toBe("CONFIRMED");
    expect((await admin("patch", `/api/v1/admin/bookings/${booking.id}`, { status: "CANCELLED" })).status).toBe(200);
    expect((await admin("patch", `/api/v1/admin/bookings/${booking.id}`, { status: "CANCELLED" })).status).toBe(200);

    await prisma.payment.deleteMany({ where: { bookingId: booking.id } });
    await prisma.booking.delete({ where: { id: booking.id } });
    await prisma.departureBatch.deleteMany({ where: { tripId: trip.body.data.id } });
    await prisma.trip.delete({ where: { id: trip.body.data.id } });
    await prisma.destination.delete({ where: { id: destination.body.data.id } });
    await admin("delete", `/api/v1/admin/tickets/${ticket.body.data.id}`);

    vi.spyOn(prisma.payment, "aggregate").mockResolvedValue({ _sum: { amountPaise: null } } as never);
    expect((await admin("get", "/api/v1/admin/dashboard")).body.data.capturedPaise).toBe(0);
    vi.restoreAllMocks();

    const spies: Array<[() => void, "get" | "post" | "patch" | "put" | "delete", string, object?]> = [
      [() => vi.spyOn(prisma.enquiry, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/enquiries"],
      [() => vi.spyOn(prisma.enquiry, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/enquiries/x", { status: "CLOSED" }],
      [() => vi.spyOn(prisma.enquiry, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/enquiries/x"],
      [() => vi.spyOn(prisma.notification, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/notifications"],
      [() => vi.spyOn(prisma.notification, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/notifications/x", { isRead: true }],
      [() => vi.spyOn(prisma.notification, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/notifications", { userId: travellerId, title: "Hi", body: "Hello" }],
      [() => vi.spyOn(prisma.notification, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/notifications/x"],
      [() => vi.spyOn(prisma.notification, "updateMany").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/notifications/read-all"],
      [() => vi.spyOn(prisma.booking, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/bookings"],
      [() => vi.spyOn(prisma.booking, "findUnique").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/bookings/x", { status: "CONFIRMED" }],
      [() => vi.spyOn(prisma.booking, "findUnique").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/bookings/x/payments", { amountPaise: 1000 }],
      [() => vi.spyOn(prisma.payment, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/payments"],
      [() => vi.spyOn(prisma.user, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/users"],
      [() => vi.spyOn(prisma.user, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/users", { email: "z@example.com", fullName: "Zed User", password: "TravelTest!23" }],
      [() => vi.spyOn(prisma.user, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/users/x", { fullName: "Zed" }],
      [() => vi.spyOn(prisma.destination, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/destinations"],
      [() => vi.spyOn(prisma.destination, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/destinations", { name: "Fail", scope: "DOMESTIC", summary: "Fail dest", description: "Fail dest" }],
      [() => vi.spyOn(prisma.destination, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/destinations/x", { summary: "Nope" }],
      [() => vi.spyOn(prisma.destination, "findUnique").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/destinations/x"],
      [() => vi.spyOn(prisma.trip, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/trips"],
      [() => vi.spyOn(prisma.trip, "findUnique").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/trips/x"],
      [() => vi.spyOn(prisma.trip, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/trips", { destinationId: "00000000-0000-4000-8000-000000000000", title: "Fail trip", summary: "Fail trip", description: "Fail trip", durationNights: 2, durationDays: 3, startingPricePaise: 1000 }],
      [() => vi.spyOn(prisma.trip, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/trips/x", { title: "Nope" }],
      [() => vi.spyOn(prisma.booking, "count").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/trips/x"],
      [() => vi.spyOn(prisma, "$transaction").mockRejectedValue(new Error("db")), "put", "/api/v1/admin/trips/x/itinerary", [{ dayNumber: 1, title: "Day", description: "Plan" }]],
      [() => vi.spyOn(prisma.roomType, "findUnique").mockRejectedValue(new Error("db")), "put", "/api/v1/admin/trips/x/pricing", [{ roomType: "Triple", adultPricePaise: 1000 }]],
      [() => vi.spyOn(prisma, "$transaction").mockRejectedValue(new Error("db")), "put", "/api/v1/admin/trips/x/lists", { inclusions: ["Stay"] }],
      [() => vi.spyOn(prisma.departureBatch, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/trips/x/departures", { startDate: "2027-01-01", endDate: "2027-01-02", pickupLocation: "Delhi", capacity: 8 }],
      [() => vi.spyOn(prisma.departureBatch, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/departures/x", { status: "OPEN" }],
      [() => vi.spyOn(prisma.booking, "count").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/departures/x"],
      [() => vi.spyOn(prisma.review, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/reviews"],
      [() => vi.spyOn(prisma.review, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/reviews/x", { isPublished: true }],
      [() => vi.spyOn(prisma.review, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/reviews/x"],
      [() => vi.spyOn(prisma.blog, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/blogs"],
      [() => vi.spyOn(prisma.blog, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/blogs", { title: "Fail blog", excerpt: "Fail excerpt", body: "Fail body" }],
      [() => vi.spyOn(prisma.blog, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/blogs/x", { title: "Nope" }],
      [() => vi.spyOn(prisma.blog, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/blogs/x"],
      [() => vi.spyOn(prisma.faq, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/faqs"],
      [() => vi.spyOn(prisma.faq, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/faqs", { question: "Fail question?", answer: "Fail answer." }],
      [() => vi.spyOn(prisma.faq, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/faqs/x", { answer: "Nope" }],
      [() => vi.spyOn(prisma.faq, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/faqs/x"],
      [() => vi.spyOn(prisma.websiteContent, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/pages"],
      [() => vi.spyOn(prisma.websiteContent, "upsert").mockRejectedValue(new Error("db")), "put", "/api/v1/admin/pages/terms", { title: "Terms", body: "Advance first." }],
      [() => vi.spyOn(prisma.coupon, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/coupons"],
      [() => vi.spyOn(prisma.coupon, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/coupons", { code: "FAIL500" }],
      [() => vi.spyOn(prisma.coupon, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/coupons/x", { isActive: false }],
      [() => vi.spyOn(prisma.coupon, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/coupons/x"],
      [() => vi.spyOn(prisma.newsletterSubscriber, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/newsletter"],
      [() => vi.spyOn(prisma.newsletterSubscriber, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/newsletter/x"],
      [() => vi.spyOn(prisma.businessSetting, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/settings"],
      [() => vi.spyOn(prisma.businessSetting, "upsert").mockRejectedValue(new Error("db")), "put", "/api/v1/admin/settings", { phone: "9103369258" }],
      [() => vi.spyOn(prisma.supportTicket, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/tickets"],
      [() => vi.spyOn(prisma.supportTicket, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/tickets", { subject: "Fail", message: "Fail" }],
      [() => vi.spyOn(prisma.supportTicket, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/tickets/x", { status: "CLOSED" }],
      [() => vi.spyOn(prisma.supportTicket, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/tickets/x"],
      [() => vi.spyOn(prisma.testimonial, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/testimonials"],
      [() => vi.spyOn(prisma.testimonial, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/testimonials", { authorName: "Fail", quote: "Fail quote" }],
      [() => vi.spyOn(prisma.testimonial, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/testimonials/x", { isPublished: false }],
      [() => vi.spyOn(prisma.testimonial, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/testimonials/x"],
      [() => vi.spyOn(prisma.auditLog, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/audit"],
      [() => vi.spyOn(prisma.enquiry, "count").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/dashboard"],
      [() => vi.spyOn(prisma.tripCategory, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/categories"],
      [() => vi.spyOn(prisma.tripCategory, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/categories", { name: "Fail cat" }],
      [() => vi.spyOn(prisma.tripCategory, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/categories/x", { name: "Nope" }],
      [() => vi.spyOn(prisma.tripCategoryMap, "deleteMany").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/categories/x"],
      [() => vi.spyOn(prisma.mediaAsset, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/uploads"],
      [() => vi.spyOn(prisma.mediaAsset, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/uploads", { mimeType: "image/png", data: "iVBORw0KGgo=" }],
      [() => vi.spyOn(prisma.mediaAsset, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/uploads/x"],
      [() => vi.spyOn(prisma.payment, "findUnique").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/payments/x/confirm"],
      [() => vi.spyOn(prisma.payment, "findUnique").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/payments/x/reject"],
      [() => vi.spyOn(prisma.payment, "findUnique").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/payments/x", { status: "FAILED" }],
      [() => vi.spyOn(prisma.payment, "findUnique").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/payments/x"],
      [() => vi.spyOn(prisma.booking, "count").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/users/x"],
      [() => vi.spyOn(prisma.review, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/reviews", { userId: travellerId, tripId: "00000000-0000-4000-8000-000000000000", rating: 5, body: "Fail review" }],
      [() => vi.spyOn(prisma.homepageBanner, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/banners"],
      [() => vi.spyOn(prisma.homepageBanner, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/banners", { title: "Fail banner", imageUrl: "/x.jpg" }],
      [() => vi.spyOn(prisma.homepageBanner, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/banners/x", { title: "Nope" }],
      [() => vi.spyOn(prisma.homepageBanner, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/banners/x"],
      [() => vi.spyOn(prisma.homepageSection, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/sections"],
      [() => vi.spyOn(prisma.homepageSection, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/sections", { key: "fail", title: "Fail", body: "Fail body" }],
      [() => vi.spyOn(prisma.homepageSection, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/sections/x", { title: "Nope" }],
      [() => vi.spyOn(prisma.homepageSection, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/sections/x"],
      [() => vi.spyOn(prisma.tripType, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/trip-types"],
      [() => vi.spyOn(prisma.tripType, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/trip-types", { name: "Fail type" }],
      [() => vi.spyOn(prisma.tripType, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/trip-types/x", { name: "Nope" }],
      [() => vi.spyOn(prisma.tripTypeMap, "deleteMany").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/trip-types/x"],
      [() => vi.spyOn(prisma.refund, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/refunds"],
      [() => vi.spyOn(prisma.refund, "create").mockRejectedValue(new Error("db")), "post", "/api/v1/admin/refunds", { bookingId: "00000000-0000-4000-8000-000000000000", paymentId: "00000000-0000-4000-8000-000000000001", amountPaise: 1000 }],
      [() => vi.spyOn(prisma.refund, "update").mockRejectedValue(new Error("db")), "patch", "/api/v1/admin/refunds/x", { status: "COMPLETED" }],
      [() => vi.spyOn(prisma.refund, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/refunds/x"],
      [() => vi.spyOn(prisma.wishlist, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/wishlists"],
      [() => vi.spyOn(prisma.wishlist, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/wishlists/u/t"],
      [() => vi.spyOn(prisma.seatHold, "findMany").mockRejectedValue(new Error("db")), "get", "/api/v1/admin/holds"],
      [() => vi.spyOn(prisma.seatHold, "delete").mockRejectedValue(new Error("db")), "delete", "/api/v1/admin/holds/x"],
    ];
    for (const [spy, method, path, body] of spies) {
      spy();
      expect((await admin(method, path, body)).status).toBe(500);
      vi.restoreAllMocks();
    }

    vi.spyOn(prisma.user, "findUnique").mockRejectedValue(new Error("db"));
    expect((await admin("get", "/api/v1/admin/dashboard")).status).toBe(500);
    vi.restoreAllMocks();
  });
});
