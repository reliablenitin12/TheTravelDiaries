import { Router } from "express";
import argon2 from "argon2";
import { z } from "zod";
import { advancePerPersonPaise } from "../../lib/advance.js";
import { syncBookingAfterPayment } from "../../lib/bookingPayments.js";
import { bookingHoldsSeats, expireUnpaidBookings, restoreHeldSeats } from "../../lib/expireBookings.js";
import { loadCmsSettings } from "../../lib/cms.js";
import { prisma } from "../../lib/prisma.js";
import { saveUploadedImage } from "../../lib/uploads.js";
import { requireAdmin } from "../../middleware/auth.js";
import { fail, ok } from "../../utils/apiResponse.js";

export const adminRouter = Router();
adminRouter.use("/admin", requireAdmin);

async function audit(actorId: string, action: string, entityType: string, entityId?: string, metadata?: object) {
  await prisma.auditLog.create({ data: { actorId, action, entityType, entityId, metadata } });
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function assignTripCategories(tripId: string, categoryIds?: string[]) {
  if (!categoryIds) return;
  await prisma.tripCategoryMap.deleteMany({ where: { tripId } });
  if (!categoryIds.length) return;
  await prisma.tripCategoryMap.createMany({
    data: categoryIds.map((categoryId) => ({ tripId, categoryId })),
  });
}

async function assignTripTypes(tripId: string, typeIds?: string[]) {
  if (!typeIds) return;
  await prisma.tripTypeMap.deleteMany({ where: { tripId } });
  if (!typeIds.length) return;
  await prisma.tripTypeMap.createMany({
    data: typeIds.map((typeId) => ({ tripId, typeId })),
  });
}

adminRouter.get("/admin/dashboard", async (_req, res, next) => {
  try {
    const [enquiries, bookings, payments, users, trips, unread, revenue] = await Promise.all([
      prisma.enquiry.count({ where: { status: "NEW" } }),
      prisma.booking.count(),
      prisma.payment.count(),
      prisma.user.count(),
      prisma.trip.count(),
      prisma.notification.count({ where: { isRead: false } }),
      prisma.payment.aggregate({ where: { status: "CAPTURED" }, _sum: { amountPaise: true } }),
    ]);
    return ok(res, {
      newEnquiries: enquiries,
      bookings,
      payments,
      users,
      trips,
      unreadNotifications: unread,
      capturedPaise: revenue._sum.amountPaise ?? 0,
    });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/enquiries", async (_req, res, next) => {
  try {
    return ok(res, await prisma.enquiry.findMany({ orderBy: { createdAt: "desc" } }));
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/enquiries/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        status: z.enum(["NEW", "IN_PROGRESS", "RESOLVED", "CLOSED"]).optional(),
        name: z.string().min(2).optional(),
        email: z.string().email().optional(),
        phone: z.string().min(10).optional(),
        destination: z.string().optional().nullable(),
        message: z.string().optional().nullable(),
      })
      .parse(req.body);
    const enquiry = await prisma.enquiry.update({ where: { id: String(req.params.id) }, data: body });
    await audit(req.user!.id, "enquiry.update", "Enquiry", enquiry.id, body);
    return ok(res, enquiry);
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/enquiries/:id", async (req, res, next) => {
  try {
    await prisma.enquiry.delete({ where: { id: String(req.params.id) } });
    await audit(req.user!.id, "enquiry.delete", "Enquiry", String(req.params.id));
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/notifications", async (_req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      include: { user: { select: { fullName: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    });
    return ok(res, notifications);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/notifications/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        isRead: z.boolean().optional(),
        title: z.string().min(2).optional(),
        body: z.string().min(2).optional(),
      })
      .parse(req.body);
    return ok(res, await prisma.notification.update({ where: { id: String(req.params.id) }, data: body }));
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/notifications", async (req, res, next) => {
  try {
    const body = z.object({ userId: z.string().uuid(), title: z.string().min(2), body: z.string().min(2) }).parse(req.body);
    const notification = await prisma.notification.create({ data: body });
    await audit(req.user!.id, "notification.create", "Notification", notification.id);
    return ok(res, notification, undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/notifications/:id", async (req, res, next) => {
  try {
    await prisma.notification.delete({ where: { id: String(req.params.id) } });
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/notifications/read-all", async (req, res, next) => {
  try {
    await prisma.notification.updateMany({ where: { userId: req.user!.id, isRead: false }, data: { isRead: true } });
    return ok(res, { updated: true });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/bookings", async (_req, res, next) => {
  try {
    await expireUnpaidBookings();
    const bookings = await prisma.booking.findMany({
      include: {
        user: { select: { fullName: true, email: true, phone: true } },
        trip: { select: { title: true, slug: true } },
        batch: true,
        travellers: true,
        payments: { orderBy: { createdAt: "asc" } },
        history: { orderBy: { createdAt: "asc" } },
        hold: true,
      },
      orderBy: { createdAt: "desc" },
    });
    return ok(res, bookings);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/bookings/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        status: z
          .enum([
            "PENDING_PAYMENT",
            "PARTIALLY_PAID",
            "CONFIRMED",
            "COMPLETED",
            "PAYMENT_FAILED",
            "CANCELLED",
            "REFUND_PENDING",
            "REFUNDED",
          ])
          .optional(),
        note: z.string().optional(),
        travellers: z
          .array(
            z.object({
              fullName: z.string().min(2),
              email: z.string().optional().nullable(),
              phone: z.string().optional().nullable(),
              gender: z.string().optional().nullable(),
              isChild: z.boolean().optional(),
            }),
          )
          .optional(),
      })
      .parse(req.body);
    if (!body.status && !body.travellers) {
      return fail(res, 400, "BOOKING_UPDATE_EMPTY", "Send a status or traveller list to update this booking");
    }
    const booking = await prisma.booking.findUnique({ where: { id: String(req.params.id) } });
    if (!booking) return fail(res, 404, "BOOKING_NOT_FOUND", "Booking not found");

    const updated = await prisma.$transaction(async (tx) => {
      if (body.status === "CANCELLED" && bookingHoldsSeats(booking.status)) {
        await tx.seatHold.deleteMany({ where: { bookingId: booking.id } });
        await restoreHeldSeats(tx, booking.batchId, booking.travellerCount);
      }
      if (body.travellers) {
        await tx.bookingTraveller.deleteMany({ where: { bookingId: booking.id } });
        if (body.travellers.length) {
          await tx.bookingTraveller.createMany({
            data: body.travellers.map((traveller) => ({
              bookingId: booking.id,
              fullName: traveller.fullName,
              email: traveller.email || null,
              phone: traveller.phone || null,
              gender: traveller.gender || null,
              isChild: traveller.isChild ?? false,
            })),
          });
        }
      }
      return tx.booking.update({
        where: { id: booking.id },
        data: {
          ...(body.status ? { status: body.status } : {}),
          ...(body.travellers ? { travellerCount: body.travellers.length || booking.travellerCount } : {}),
          ...(body.status
            ? { history: { create: { fromStatus: booking.status, toStatus: body.status, note: body.note ?? "Updated by Super Admin" } } }
            : {}),
        },
        include: { trip: true, batch: true, user: true, payments: true, travellers: true },
      });
    });
    await audit(req.user!.id, "booking.update", "Booking", booking.id, body);
    return ok(res, updated);
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/bookings/:id/payments", async (req, res, next) => {
  try {
    z.object({ amountPaise: z.number().int().positive(), note: z.string().optional() }).parse(req.body);
    const booking = await prisma.booking.findUnique({ where: { id: String(req.params.id) } });
    if (!booking) return fail(res, 404, "BOOKING_NOT_FOUND", "Booking not found");
    return fail(res, 409, "PAYMENT_LOCKED", "Payment details cannot be added by hand. Ask the traveller to submit the UPI reference, then confirm it.");
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/payments", async (_req, res, next) => {
  try {
    const payments = await prisma.payment.findMany({
      include: {
        booking: {
          include: {
            user: { select: { fullName: true, email: true, phone: true } },
            trip: { select: { title: true } },
            travellers: { select: { fullName: true, phone: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return ok(res, payments);
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/payments/:id/confirm", async (req, res, next) => {
  try {
    const payment = await prisma.payment.findUnique({ where: { id: String(req.params.id) } });
    if (!payment) return fail(res, 404, "PAYMENT_NOT_FOUND", "Payment not found");
    if (payment.status === "CAPTURED") {
      const booking = await prisma.booking.findUnique({
        where: { id: payment.bookingId },
        include: { payments: true, trip: true, user: true, travellers: true, batch: true },
      });
      return ok(res, booking);
    }
    if (payment.status !== "PENDING") return fail(res, 409, "PAYMENT_NOT_PENDING", "Only a waiting payment can be confirmed");
    const booking = await prisma.booking.findUnique({ where: { id: payment.bookingId } });
    if (!booking) return fail(res, 404, "BOOKING_NOT_FOUND", "Booking not found");
    if (["CANCELLED", "EXPIRED", "REFUNDED"].includes(booking.status)) {
      return fail(res, 409, "BOOKING_CLOSED", "This booking is closed. Mark the payment as not received if the money did not come in.");
    }
    const updated = await prisma.$transaction(async (tx) => {
      await tx.payment.update({ where: { id: payment.id }, data: { status: "CAPTURED" } });
      return syncBookingAfterPayment(tx, payment.bookingId, "Payment confirmed by Super Admin");
    });
    await prisma.notification.create({
      data: {
        userId: updated.userId,
        title: "Payment received",
        body: `${updated.bookingNumber}: Super Admin confirmed ${payment.providerPaymentId || "your payment"}. Received ₹${(updated.amountPaidPaise / 100).toFixed(2)}.`,
      },
    });
    await audit(req.user!.id, "payment.confirm", "Payment", payment.id);
    return ok(res, updated);
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/payments/:id/reject", async (req, res, next) => {
  try {
    const payment = await prisma.payment.findUnique({ where: { id: String(req.params.id) } });
    if (!payment) return fail(res, 404, "PAYMENT_NOT_FOUND", "Payment not found");
    if (payment.status !== "PENDING") return fail(res, 409, "PAYMENT_NOT_PENDING", "Only a waiting payment can be marked as not received");
    const booking = await prisma.booking.findUniqueOrThrow({ where: { id: payment.bookingId } });
    const updated = await prisma.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
    await prisma.bookingStatusHistory.create({
      data: {
        bookingId: payment.bookingId,
        toStatus: booking.status,
        note: "Payment not received. Super Admin asked the traveller to pay again.",
      },
    });
    await prisma.notification.create({
      data: {
        userId: booking.userId,
        title: "Payment not received",
        body: `${booking.bookingNumber}: Super Admin could not find ${payment.providerPaymentId || "this payment"}. Please pay again.`,
      },
    });
    await audit(req.user!.id, "payment.reject", "Payment", payment.id);
    return ok(res, updated);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/payments/:id", async (req, res, next) => {
  try {
    z.object({ status: z.enum(["CREATED", "PENDING", "AUTHORIZED", "CAPTURED", "FAILED", "REFUNDED"]) }).parse(req.body);
    const payment = await prisma.payment.findUnique({ where: { id: String(req.params.id) } });
    if (!payment) return fail(res, 404, "PAYMENT_NOT_FOUND", "Payment not found");
    return fail(res, 409, "PAYMENT_LOCKED", "Payment details cannot be edited. Confirm whether the payment was received.");
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/payments/:id", async (req, res, next) => {
  try {
    const payment = await prisma.payment.findUnique({ where: { id: String(req.params.id) } });
    if (!payment) return fail(res, 404, "PAYMENT_NOT_FOUND", "Payment not found");
    return fail(res, 409, "PAYMENT_LOCKED", "Payment details cannot be deleted. Confirm whether the payment was received.");
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/users", async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        phone: true,
        fullName: true,
        status: true,
        createdAt: true,
        roles: { include: { role: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return ok(
      res,
      users.map((user) => ({ ...user, roles: user.roles.map((item) => item.role.name) })),
    );
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/users", async (req, res, next) => {
  try {
    const body = z
      .object({
        email: z.string().email(),
        fullName: z.string().min(2),
        phone: z.string().min(10).optional(),
        password: z.string().min(8),
        role: z.enum(["SUPER_ADMIN", "ADMIN", "OPERATIONS_MANAGER", "BOOKING_MANAGER", "CONTENT_MANAGER", "SUPPORT_EXECUTIVE"]).optional(),
      })
      .parse(req.body);
    const user = await prisma.user.create({
      data: {
        email: body.email,
        fullName: body.fullName,
        phone: body.phone,
        passwordHash: await argon2.hash(body.password),
      },
    });
    if (body.role) {
      const role = await prisma.role.findUnique({ where: { name: body.role } });
      if (role) await prisma.userRole.create({ data: { userId: user.id, roleId: role.id } });
    }
    await audit(req.user!.id, "user.create", "User", user.id);
    return ok(res, { id: user.id, email: user.email, fullName: user.fullName }, undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/users/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        fullName: z.string().min(2).optional(),
        phone: z.string().min(10).optional(),
        status: z.enum(["ACTIVE", "BLOCKED", "DEACTIVATED"]).optional(),
        password: z.string().min(8).optional(),
        role: z.enum(["SUPER_ADMIN", "ADMIN", "OPERATIONS_MANAGER", "BOOKING_MANAGER", "CONTENT_MANAGER", "SUPPORT_EXECUTIVE"]).optional().nullable(),
      })
      .parse(req.body);
    const user = await prisma.user.update({
      where: { id: String(req.params.id) },
      data: {
        fullName: body.fullName,
        phone: body.phone,
        status: body.status,
        passwordHash: body.password ? await argon2.hash(body.password) : undefined,
      },
      select: { id: true, email: true, fullName: true, phone: true, status: true },
    });
    if (body.role) {
      const role = await prisma.role.findUnique({ where: { name: body.role } });
      if (role) {
        await prisma.userRole.deleteMany({ where: { userId: user.id } });
        await prisma.userRole.create({ data: { userId: user.id, roleId: role.id } });
      }
    }
    if (body.role === null) {
      await prisma.userRole.deleteMany({ where: { userId: user.id } });
    }
    await audit(req.user!.id, "user.update", "User", user.id, { ...body, password: body.password ? "updated" : undefined });
    return ok(res, user);
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/users/:id", async (req, res, next) => {
  try {
    const id = String(req.params.id);
    if (id === req.user!.id) return fail(res, 409, "CANNOT_DELETE_SELF", "You cannot delete the signed-in Super Admin");
    const bookings = await prisma.booking.count({ where: { userId: id } });
    if (bookings) return fail(res, 409, "USER_HAS_BOOKINGS", "This traveller has bookings. Block the account instead.");
    await prisma.review.deleteMany({ where: { userId: id } });
    await prisma.wishlist.deleteMany({ where: { userId: id } });
    await prisma.notification.deleteMany({ where: { userId: id } });
    await prisma.user.delete({ where: { id } });
    await audit(req.user!.id, "user.delete", "User", id);
    return ok(res, { id });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/destinations", async (_req, res, next) => {
  try {
    return ok(
      res,
      await prisma.destination.findMany({
        include: { images: { orderBy: { sortOrder: "asc" } } },
        orderBy: { name: "asc" },
      }),
    );
  } catch (error) {
    next(error);
  }
});

const destinationSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2).optional(),
  scope: z.enum(["DOMESTIC", "INTERNATIONAL"]),
  region: z.string().optional(),
  summary: z.string().min(4).optional(),
  description: z.string().min(4).optional(),
  bestTimeToVisit: z.string().optional().nullable(),
  heroImageUrl: z.string().optional().nullable(),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
  isPublished: z.boolean().optional(),
  images: z.array(z.string().min(1)).max(5).optional(),
});

function destinationImageUrls(images?: string[]) {
  return [...new Set((images ?? []).map((url) => url.trim()).filter(Boolean))];
}

async function replaceDestinationImages(destinationId: string, images: string[]) {
  await prisma.destinationImage.deleteMany({ where: { destinationId } });
  if (!images.length) return;
  await prisma.destinationImage.createMany({
    data: images.map((url, sortOrder) => ({ destinationId, url, sortOrder })),
  });
}

adminRouter.post("/admin/destinations", async (req, res, next) => {
  try {
    const { images, ...body } = destinationSchema.parse(req.body);
    const urls = destinationImageUrls(images);
    const destination = await prisma.destination.create({
      data: {
        ...body,
        slug: body.slug || slugify(body.name),
        summary: body.summary || `${body.name} journeys`,
        description: body.description || `Trips to ${body.name}`,
        heroImageUrl: body.heroImageUrl || urls[0] || null,
        isPublished: body.isPublished ?? true,
      },
    });
    if (urls.length) await replaceDestinationImages(destination.id, urls);
    await audit(req.user!.id, "destination.create", "Destination", destination.id);
    return ok(
      res,
      await prisma.destination.findUniqueOrThrow({
        where: { id: destination.id },
        include: { images: { orderBy: { sortOrder: "asc" } } },
      }),
      undefined,
      201,
    );
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/destinations/:id", async (req, res, next) => {
  try {
    const { images, ...body } = destinationSchema.partial().parse(req.body);
    const destinationId = String(req.params.id);
    const urls = images ? destinationImageUrls(images) : undefined;
    await prisma.destination.update({
      where: { id: destinationId },
      data: {
        ...body,
        ...(urls ? { heroImageUrl: body.heroImageUrl === undefined ? urls[0] || null : body.heroImageUrl } : {}),
      },
    });
    if (urls) await replaceDestinationImages(destinationId, urls);
    const destination = await prisma.destination.findUniqueOrThrow({
      where: { id: destinationId },
      include: { images: { orderBy: { sortOrder: "asc" } } },
    });
    await audit(req.user!.id, "destination.update", "Destination", destination.id);
    return ok(res, destination);
  } catch (error) {
    next(error);
  }
});

async function deleteTripCompletely(tripId: string) {
  const bookings = await prisma.booking.findMany({ where: { tripId }, select: { id: true } });
  const bookingIds = bookings.map((booking) => booking.id);
  if (bookingIds.length) {
    await prisma.refund.deleteMany({ where: { bookingId: { in: bookingIds } } });
    await prisma.invoice.deleteMany({ where: { bookingId: { in: bookingIds } } });
    await prisma.payment.deleteMany({ where: { bookingId: { in: bookingIds } } });
    await prisma.bookingStatusHistory.deleteMany({ where: { bookingId: { in: bookingIds } } });
    await prisma.bookingTraveller.deleteMany({ where: { bookingId: { in: bookingIds } } });
    await prisma.seatHold.deleteMany({ where: { bookingId: { in: bookingIds } } });
    await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
  }
  await prisma.review.deleteMany({ where: { tripId } });
  await prisma.wishlist.deleteMany({ where: { tripId } });
  await prisma.trip.delete({ where: { id: tripId } });
}

adminRouter.delete("/admin/destinations/:id", async (req, res, next) => {
  try {
    const destinationId = String(req.params.id);
    const destination = await prisma.destination.findUnique({ where: { id: destinationId }, select: { id: true } });
    if (!destination) return fail(res, 404, "DESTINATION_NOT_FOUND", "Destination not found");
    const trips = await prisma.trip.findMany({ where: { destinationId }, select: { id: true } });
    for (const trip of trips) {
      await deleteTripCompletely(trip.id);
    }
    await prisma.blog.updateMany({ where: { destinationId }, data: { destinationId: null } });
    await prisma.destination.delete({ where: { id: destinationId } });
    await audit(req.user!.id, "destination.delete", "Destination", destinationId, { deletedTrips: trips.length });
    return ok(res, { id: destinationId, deletedTrips: trips.length });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/trips", async (_req, res, next) => {
  try {
    const trips = await prisma.trip.findMany({
      include: { destination: { select: { name: true, slug: true } }, departures: true },
      orderBy: { updatedAt: "desc" },
    });
    return ok(res, trips);
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/trips/:id", async (req, res, next) => {
  try {
    const trip = await prisma.trip.findUnique({
      where: { id: String(req.params.id) },
      include: {
        destination: true,
        categories: { include: { category: true } },
        types: { include: { type: true } },
        itinerary: { orderBy: { dayNumber: "asc" } },
        inclusions: true,
        exclusions: true,
        faqs: true,
        images: { orderBy: { sortOrder: "asc" } },
        pricing: { include: { roomType: true } },
        departures: { orderBy: { startDate: "asc" } },
      },
    });
    if (!trip) return fail(res, 404, "TRIP_NOT_FOUND", "Trip not found");
    return ok(res, trip);
  } catch (error) {
    next(error);
  }
});

const tripSchema = z.object({
  destinationId: z.string().uuid(),
  title: z.string().min(3),
  slug: z.string().min(3).optional(),
  summary: z.string().min(4),
  description: z.string().min(4),
  durationNights: z.number().int().min(1),
  durationDays: z.number().int().min(1),
  difficulty: z.string().optional().nullable(),
  minAge: z.number().int().min(0).optional().nullable(),
  maxAge: z.number().int().min(0).optional().nullable(),
  maxGroupSize: z.number().int().positive().optional().nullable(),
  pickupLocation: z.string().optional().nullable(),
  dropLocation: z.string().optional().nullable(),
  startingPricePaise: z.number().int().positive(),
  compareAtPricePaise: z.number().int().positive().optional().nullable(),
  badge: z.string().optional().nullable(),
  heroImageUrl: z.string().optional().nullable(),
  highlights: z.array(z.string()).optional(),
  thingsToCarry: z.string().optional().nullable(),
  cancellationPolicy: z.string().optional().nullable(),
  advancePerPersonPaise: z.number().int().positive().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "UNPUBLISHED", "ARCHIVED"]).optional(),
  isFeatured: z.boolean().optional(),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
  categoryIds: z.array(z.string().uuid()).optional(),
  typeIds: z.array(z.string().uuid()).optional(),
});

adminRouter.post("/admin/trips", async (req, res, next) => {
  try {
    const { categoryIds, typeIds, ...body } = tripSchema.parse(req.body);
    const trip = await prisma.trip.create({
      data: {
        ...body,
        slug: body.slug || slugify(body.title),
        highlights: body.highlights ?? [],
        status: body.status ?? "DRAFT",
        advancePerPersonPaise: advancePerPersonPaise(),
      },
    });
    await assignTripCategories(trip.id, categoryIds);
    await assignTripTypes(trip.id, typeIds);
    await audit(req.user!.id, "trip.create", "Trip", trip.id);
    return ok(res, trip, undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/trips/:id", async (req, res, next) => {
  try {
    const { categoryIds, typeIds, ...body } = tripSchema.partial().parse(req.body);
    const trip = await prisma.trip.update({
      where: { id: String(req.params.id) },
      data: {
        ...body,
        ...(body.startingPricePaise ? { advancePerPersonPaise: advancePerPersonPaise() } : {}),
      },
    });
    await assignTripCategories(trip.id, categoryIds);
    await assignTripTypes(trip.id, typeIds);
    await audit(req.user!.id, "trip.update", "Trip", trip.id);
    return ok(res, trip);
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/trips/:id", async (req, res, next) => {
  try {
    const bookings = await prisma.booking.count({ where: { tripId: String(req.params.id) } });
    if (bookings) {
      const trip = await prisma.trip.update({ where: { id: String(req.params.id) }, data: { status: "ARCHIVED" } });
      await audit(req.user!.id, "trip.archive", "Trip", trip.id);
      return ok(res, trip);
    }
    await prisma.review.deleteMany({ where: { tripId: String(req.params.id) } });
    await prisma.trip.delete({ where: { id: String(req.params.id) } });
    await audit(req.user!.id, "trip.delete", "Trip", String(req.params.id));
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.put("/admin/trips/:id/itinerary", async (req, res, next) => {
  try {
    const days = z
      .array(
        z.object({
          dayNumber: z.number().int().min(1),
          title: z.string().min(2),
          description: z.string().min(2),
          meals: z.string().optional().nullable(),
          accommodation: z.string().optional().nullable(),
          imageUrl: z.string().optional().nullable(),
          distanceKm: z.number().optional().nullable(),
          travelHours: z.number().optional().nullable(),
        }),
      )
      .parse(req.body);
    const tripId = String(req.params.id);
    await prisma.$transaction(async (tx) => {
      await tx.itineraryDay.deleteMany({ where: { tripId } });
      for (const day of days) {
        await tx.itineraryDay.create({ data: { tripId, ...day } });
      }
    });
    await audit(req.user!.id, "itinerary.update", "Trip", tripId);
    return ok(res, await prisma.itineraryDay.findMany({ where: { tripId }, orderBy: { dayNumber: "asc" } }));
  } catch (error) {
    next(error);
  }
});

adminRouter.put("/admin/trips/:id/pricing", async (req, res, next) => {
  try {
    const rows = z
      .array(
        z.object({
          roomType: z.string().min(2),
          adultPricePaise: z.number().int().positive(),
          childPricePaise: z.number().int().positive().optional().nullable(),
          taxPercent: z.number().min(0).optional(),
        }),
      )
      .parse(req.body);
    const tripId = String(req.params.id);
    for (const row of rows) {
      const room = await prisma.roomType.findUnique({ where: { name: row.roomType } });
      if (!room) continue;
      await prisma.tripPricing.upsert({
        where: { tripId_roomTypeId: { tripId, roomTypeId: room.id } },
        update: { adultPricePaise: row.adultPricePaise, childPricePaise: row.childPricePaise, taxPercent: row.taxPercent },
        create: {
          tripId,
          roomTypeId: room.id,
          adultPricePaise: row.adultPricePaise,
          childPricePaise: row.childPricePaise,
          taxPercent: row.taxPercent ?? 0,
        },
      });
    }
    await audit(req.user!.id, "pricing.update", "Trip", tripId);
    return ok(res, await prisma.tripPricing.findMany({ where: { tripId }, include: { roomType: true } }));
  } catch (error) {
    next(error);
  }
});

adminRouter.put("/admin/trips/:id/lists", async (req, res, next) => {
  try {
    const body = z
      .object({
        inclusions: z.array(z.string()).optional(),
        exclusions: z.array(z.string()).optional(),
        faqs: z.array(z.object({ question: z.string(), answer: z.string() })).optional(),
        images: z.array(z.union([z.string(), z.object({ url: z.string(), alt: z.string().optional().nullable() })])).optional(),
      })
      .parse(req.body);
    const tripId = String(req.params.id);
    await prisma.$transaction(async (tx) => {
      if (body.inclusions) {
        await tx.inclusion.deleteMany({ where: { tripId } });
        await tx.inclusion.createMany({ data: body.inclusions.map((label) => ({ tripId, label })) });
      }
      if (body.exclusions) {
        await tx.exclusion.deleteMany({ where: { tripId } });
        await tx.exclusion.createMany({ data: body.exclusions.map((label) => ({ tripId, label })) });
      }
      if (body.faqs) {
        await tx.tripFaq.deleteMany({ where: { tripId } });
        await tx.tripFaq.createMany({ data: body.faqs.map((faq) => ({ tripId, ...faq })) });
      }
      if (body.images) {
        await tx.tripImage.deleteMany({ where: { tripId } });
        await tx.tripImage.createMany({
          data: body.images.map((image, sortOrder) =>
            typeof image === "string" ? { tripId, url: image, sortOrder } : { tripId, url: image.url, alt: image.alt, sortOrder },
          ),
        });
      }
    });
    await audit(req.user!.id, "trip.lists.update", "Trip", tripId);
    return ok(res, { tripId });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/trips/:id/departures", async (req, res, next) => {
  try {
    const body = z
      .object({
        startDate: z.string(),
        endDate: z.string(),
        pickupLocation: z.string().min(2),
        capacity: z.number().int().positive(),
        seatsAvailable: z.number().int().min(0).optional(),
        status: z.enum(["DRAFT", "OPEN", "FILLING_FAST", "SOLD_OUT", "CLOSED", "CANCELLED", "COMPLETED"]).optional(),
      })
      .parse(req.body);
    const departure = await prisma.departureBatch.create({
      data: {
        tripId: String(req.params.id),
        startDate: new Date(body.startDate),
        endDate: new Date(body.endDate),
        pickupLocation: body.pickupLocation,
        capacity: body.capacity,
        seatsAvailable: body.seatsAvailable ?? body.capacity,
        status: body.status ?? "OPEN",
      },
    });
    await audit(req.user!.id, "departure.create", "DepartureBatch", departure.id);
    return ok(res, departure, undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/departures/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        pickupLocation: z.string().optional(),
        capacity: z.number().int().positive().optional(),
        seatsAvailable: z.number().int().min(0).optional(),
        status: z.enum(["DRAFT", "OPEN", "FILLING_FAST", "SOLD_OUT", "CLOSED", "CANCELLED", "COMPLETED"]).optional(),
      })
      .parse(req.body);
    const departure = await prisma.departureBatch.update({
      where: { id: String(req.params.id) },
      data: {
        ...body,
        startDate: body.startDate ? new Date(body.startDate) : undefined,
        endDate: body.endDate ? new Date(body.endDate) : undefined,
      },
    });
    await audit(req.user!.id, "departure.update", "DepartureBatch", departure.id);
    return ok(res, departure);
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/departures/:id", async (req, res, next) => {
  try {
    const bookings = await prisma.booking.count({ where: { batchId: String(req.params.id) } });
    if (bookings) return fail(res, 409, "DEPARTURE_IN_USE", "This departure already has bookings");
    await prisma.departureBatch.delete({ where: { id: String(req.params.id) } });
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/reviews", async (_req, res, next) => {
  try {
    return ok(
      res,
      await prisma.review.findMany({
        include: { user: { select: { fullName: true } }, trip: { select: { title: true } } },
        orderBy: { createdAt: "desc" },
      }),
    );
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/reviews/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        isPublished: z.boolean().optional(),
        rating: z.number().int().min(1).max(5).optional(),
        title: z.string().optional().nullable(),
        body: z.string().min(2).optional(),
      })
      .parse(req.body);
    return ok(res, await prisma.review.update({ where: { id: String(req.params.id) }, data: body }));
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/reviews/:id", async (req, res, next) => {
  try {
    await prisma.review.delete({ where: { id: String(req.params.id) } });
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/blogs", async (_req, res, next) => {
  try {
    return ok(res, await prisma.blog.findMany({ orderBy: { updatedAt: "desc" } }));
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/blogs", async (req, res, next) => {
  try {
    const body = z
      .object({
        title: z.string().min(3),
        slug: z.string().optional(),
        excerpt: z.string().min(4),
        body: z.string().min(4),
        coverImageUrl: z.string().optional().nullable(),
        seoTitle: z.string().optional().nullable(),
        seoDescription: z.string().optional().nullable(),
        isPublished: z.boolean().optional(),
      })
      .parse(req.body);
    const blog = await prisma.blog.create({
      data: {
        ...body,
        slug: body.slug || slugify(body.title),
        isPublished: body.isPublished ?? true,
        publishedAt: new Date(),
      },
    });
    return ok(res, blog, undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/blogs/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        title: z.string().optional(),
        slug: z.string().optional(),
        excerpt: z.string().optional(),
        body: z.string().optional(),
        coverImageUrl: z.string().optional().nullable(),
        seoTitle: z.string().optional().nullable(),
        seoDescription: z.string().optional().nullable(),
        isPublished: z.boolean().optional(),
      })
      .parse(req.body);
    return ok(res, await prisma.blog.update({ where: { id: String(req.params.id) }, data: body }));
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/blogs/:id", async (req, res, next) => {
  try {
    await prisma.blog.delete({ where: { id: String(req.params.id) } });
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/faqs", async (_req, res, next) => {
  try {
    return ok(res, await prisma.faq.findMany({ orderBy: { sortOrder: "asc" } }));
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/faqs", async (req, res, next) => {
  try {
    const body = z
      .object({
        question: z.string().min(4),
        answer: z.string().min(4),
        groupName: z.string().optional().nullable(),
        sortOrder: z.number().int().optional(),
        isPublished: z.boolean().optional(),
      })
      .parse(req.body);
    return ok(res, await prisma.faq.create({ data: { ...body, isPublished: body.isPublished ?? true } }), undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/faqs/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        question: z.string().optional(),
        answer: z.string().optional(),
        groupName: z.string().optional().nullable(),
        sortOrder: z.number().int().optional(),
        isPublished: z.boolean().optional(),
      })
      .parse(req.body);
    return ok(res, await prisma.faq.update({ where: { id: String(req.params.id) }, data: body }));
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/faqs/:id", async (req, res, next) => {
  try {
    await prisma.faq.delete({ where: { id: String(req.params.id) } });
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/pages", async (_req, res, next) => {
  try {
    return ok(res, await prisma.websiteContent.findMany({ orderBy: { key: "asc" } }));
  } catch (error) {
    next(error);
  }
});

adminRouter.put("/admin/pages/:key", async (req, res, next) => {
  try {
    const body = z.object({ title: z.string().min(2), body: z.string().min(2) }).parse(req.body);
    const page = await prisma.websiteContent.upsert({
      where: { key: String(req.params.key) },
      update: body,
      create: { key: String(req.params.key), ...body },
    });
    return ok(res, page);
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/coupons", async (_req, res, next) => {
  try {
    return ok(res, await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }));
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/coupons", async (req, res, next) => {
  try {
    const body = z
      .object({
        code: z.string().min(3),
        description: z.string().optional(),
        amountOffPaise: z.number().int().positive().optional(),
        percentOff: z.number().positive().optional(),
        maxRedemptions: z.number().int().positive().optional(),
        startsAt: z.string().optional().nullable(),
        endsAt: z.string().optional().nullable(),
        isActive: z.boolean().optional(),
      })
      .parse(req.body);
    return ok(
      res,
      await prisma.coupon.create({
        data: {
          ...body,
          code: body.code.toUpperCase(),
          startsAt: body.startsAt ? new Date(body.startsAt) : undefined,
          endsAt: body.endsAt ? new Date(body.endsAt) : undefined,
        },
      }),
      undefined,
      201,
    );
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/coupons/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        code: z.string().min(3).optional(),
        isActive: z.boolean().optional(),
        description: z.string().optional().nullable(),
        amountOffPaise: z.number().int().positive().optional().nullable(),
        percentOff: z.number().positive().optional().nullable(),
        maxRedemptions: z.number().int().positive().optional().nullable(),
        startsAt: z.string().optional().nullable(),
        endsAt: z.string().optional().nullable(),
      })
      .parse(req.body);
    return ok(
      res,
      await prisma.coupon.update({
        where: { id: String(req.params.id) },
        data: {
          ...body,
          code: body.code ? body.code.toUpperCase() : undefined,
          startsAt: body.startsAt === undefined ? undefined : body.startsAt ? new Date(body.startsAt) : null,
          endsAt: body.endsAt === undefined ? undefined : body.endsAt ? new Date(body.endsAt) : null,
        },
      }),
    );
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/coupons/:id", async (req, res, next) => {
  try {
    await prisma.coupon.delete({ where: { id: String(req.params.id) } });
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/newsletter", async (_req, res, next) => {
  try {
    return ok(res, await prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" } }));
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/newsletter/:id", async (req, res, next) => {
  try {
    await prisma.newsletterSubscriber.delete({ where: { id: String(req.params.id) } });
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/settings", async (_req, res, next) => {
  try {
    return ok(res, await loadCmsSettings());
  } catch (error) {
    next(error);
  }
});

adminRouter.put("/admin/settings", async (req, res, next) => {
  try {
    const body = z.record(z.string(), z.string()).parse(req.body);
    for (const [key, value] of Object.entries(body)) {
      await prisma.businessSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
    }
    await audit(req.user!.id, "settings.update", "BusinessSetting");
    return ok(res, body);
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/tickets", async (_req, res, next) => {
  try {
    return ok(
      res,
      await prisma.supportTicket.findMany({
        include: { user: { select: { fullName: true, email: true } }, messages: true, notes: true },
        orderBy: { updatedAt: "desc" },
      }),
    );
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/tickets", async (req, res, next) => {
  try {
    const body = z
      .object({
        subject: z.string().min(3),
        userId: z.string().uuid().optional(),
        priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
        message: z.string().min(2),
      })
      .parse(req.body);
    const ticket = await prisma.supportTicket.create({
      data: {
        subject: body.subject,
        userId: body.userId,
        priority: body.priority ?? "MEDIUM",
        messages: { create: { author: "Super Admin", body: body.message } },
      },
      include: { messages: true },
    });
    await audit(req.user!.id, "ticket.create", "SupportTicket", ticket.id);
    return ok(res, ticket, undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/tickets/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        status: z.enum(["OPEN", "IN_PROGRESS", "WAITING_ON_CUSTOMER", "RESOLVED", "CLOSED"]).optional(),
        priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
        reply: z.string().min(2).optional(),
        note: z.string().min(2).optional(),
      })
      .parse(req.body);
    const ticket = await prisma.supportTicket.update({
      where: { id: String(req.params.id) },
      data: {
        status: body.status,
        priority: body.priority,
        messages: body.reply ? { create: { author: "Super Admin", body: body.reply } } : undefined,
        notes: body.note ? { create: { author: "Super Admin", body: body.note } } : undefined,
      },
      include: { messages: true, notes: true },
    });
    await audit(req.user!.id, "ticket.update", "SupportTicket", ticket.id, body);
    return ok(res, ticket);
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/tickets/:id", async (req, res, next) => {
  try {
    await prisma.supportTicket.delete({ where: { id: String(req.params.id) } });
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/testimonials", async (_req, res, next) => {
  try {
    return ok(res, await prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } }));
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/testimonials", async (req, res, next) => {
  try {
    const body = z
      .object({
        authorName: z.string().min(2),
        quote: z.string().min(4),
        tripName: z.string().optional(),
        sortOrder: z.number().int().optional(),
        isPublished: z.boolean().optional(),
      })
      .parse(req.body);
    return ok(res, await prisma.testimonial.create({ data: { ...body, isPublished: body.isPublished ?? true } }), undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/testimonials/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        authorName: z.string().optional(),
        quote: z.string().optional(),
        tripName: z.string().optional(),
        sortOrder: z.number().int().optional(),
        isPublished: z.boolean().optional(),
      })
      .parse(req.body);
    return ok(res, await prisma.testimonial.update({ where: { id: String(req.params.id) }, data: body }));
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/testimonials/:id", async (req, res, next) => {
  try {
    await prisma.testimonial.delete({ where: { id: String(req.params.id) } });
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/categories", async (_req, res, next) => {
  try {
    return ok(res, await prisma.tripCategory.findMany({ orderBy: { name: "asc" } }));
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/categories", async (req, res, next) => {
  try {
    const body = z.object({ name: z.string().min(2), slug: z.string().optional() }).parse(req.body);
    const category = await prisma.tripCategory.create({ data: { name: body.name, slug: body.slug || slugify(body.name) } });
    await audit(req.user!.id, "category.create", "TripCategory", category.id);
    return ok(res, category, undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/categories/:id", async (req, res, next) => {
  try {
    const body = z.object({ name: z.string().min(2).optional(), slug: z.string().min(2).optional() }).parse(req.body);
    const category = await prisma.tripCategory.update({ where: { id: String(req.params.id) }, data: body });
    await audit(req.user!.id, "category.update", "TripCategory", category.id);
    return ok(res, category);
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/categories/:id", async (req, res, next) => {
  try {
    await prisma.tripCategoryMap.deleteMany({ where: { categoryId: String(req.params.id) } });
    await prisma.tripCategory.delete({ where: { id: String(req.params.id) } });
    await audit(req.user!.id, "category.delete", "TripCategory", String(req.params.id));
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/uploads", async (req, res, next) => {
  try {
    const body = z
      .object({
        mimeType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
        data: z.string().min(8),
        filename: z.string().optional(),
      })
      .parse(req.body);
    const saved = saveUploadedImage(body.mimeType, body.data);
    const asset = await prisma.mediaAsset.create({
      data: { url: saved.url, mimeType: saved.mimeType, bytes: saved.bytes, publicId: saved.filename },
    });
    await audit(req.user!.id, "upload.create", "MediaAsset", asset.id);
    return ok(res, { ...saved, id: asset.id }, undefined, 201);
  } catch (error) {
    const uploadError = error as { status?: number; code?: string; message?: string };
    if (uploadError.status === 400) {
      return fail(res, 400, uploadError.code ?? "INVALID_IMAGE", uploadError.message ?? "Could not upload that image");
    }
    next(error);
  }
});

adminRouter.get("/admin/uploads", async (_req, res, next) => {
  try {
    return ok(res, await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 100 }));
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/uploads/:id", async (req, res, next) => {
  try {
    await prisma.mediaAsset.delete({ where: { id: String(req.params.id) } });
    await audit(req.user!.id, "upload.delete", "MediaAsset", String(req.params.id));
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/reviews", async (req, res, next) => {
  try {
    const body = z
      .object({
        userId: z.string().uuid(),
        tripId: z.string().uuid(),
        rating: z.number().int().min(1).max(5),
        title: z.string().optional(),
        body: z.string().min(2),
        isPublished: z.boolean().optional(),
      })
      .parse(req.body);
    const review = await prisma.review.create({ data: { ...body, isPublished: body.isPublished ?? true } });
    await audit(req.user!.id, "review.create", "Review", review.id);
    return ok(res, review, undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/audit", async (_req, res, next) => {
  try {
    return ok(
      res,
      await prisma.auditLog.findMany({
        include: { actor: { select: { fullName: true, email: true } } },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
    );
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/banners", async (_req, res, next) => {
  try {
    return ok(res, await prisma.homepageBanner.findMany({ orderBy: { sortOrder: "asc" } }));
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/banners", async (req, res, next) => {
  try {
    const body = z
      .object({
        title: z.string().min(2),
        subtitle: z.string().optional().nullable(),
        imageUrl: z.string().min(1),
        ctaLabel: z.string().optional().nullable(),
        ctaHref: z.string().optional().nullable(),
        isEnabled: z.boolean().optional(),
        sortOrder: z.number().int().optional(),
      })
      .parse(req.body);
    const banner = await prisma.homepageBanner.create({ data: { ...body, isEnabled: body.isEnabled ?? true } });
    await audit(req.user!.id, "banner.create", "HomepageBanner", banner.id);
    return ok(res, banner, undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/banners/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        title: z.string().min(2).optional(),
        subtitle: z.string().optional().nullable(),
        imageUrl: z.string().min(1).optional(),
        ctaLabel: z.string().optional().nullable(),
        ctaHref: z.string().optional().nullable(),
        isEnabled: z.boolean().optional(),
        sortOrder: z.number().int().optional(),
      })
      .parse(req.body);
    const banner = await prisma.homepageBanner.update({ where: { id: String(req.params.id) }, data: body });
    await audit(req.user!.id, "banner.update", "HomepageBanner", banner.id);
    return ok(res, banner);
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/banners/:id", async (req, res, next) => {
  try {
    await prisma.homepageBanner.delete({ where: { id: String(req.params.id) } });
    await audit(req.user!.id, "banner.delete", "HomepageBanner", String(req.params.id));
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/sections", async (_req, res, next) => {
  try {
    return ok(res, await prisma.homepageSection.findMany({ orderBy: { sortOrder: "asc" } }));
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/sections", async (req, res, next) => {
  try {
    const body = z
      .object({
        key: z.string().min(2),
        title: z.string().min(2),
        body: z.string().min(2),
        isEnabled: z.boolean().optional(),
        sortOrder: z.number().int().optional(),
      })
      .parse(req.body);
    const section = await prisma.homepageSection.create({
      data: {
        key: slugify(body.key),
        title: body.title,
        payload: { body: body.body },
        isEnabled: body.isEnabled ?? true,
        sortOrder: body.sortOrder ?? 0,
      },
    });
    await audit(req.user!.id, "section.create", "HomepageSection", section.id);
    return ok(res, section, undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/sections/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        key: z.string().min(2).optional(),
        title: z.string().min(2).optional(),
        body: z.string().min(2).optional(),
        isEnabled: z.boolean().optional(),
        sortOrder: z.number().int().optional(),
      })
      .parse(req.body);
    const section = await prisma.homepageSection.update({
      where: { id: String(req.params.id) },
      data: {
        ...(body.key ? { key: slugify(body.key) } : {}),
        ...(body.title ? { title: body.title } : {}),
        ...(body.body ? { payload: { body: body.body } } : {}),
        ...(body.isEnabled === undefined ? {} : { isEnabled: body.isEnabled }),
        ...(body.sortOrder === undefined ? {} : { sortOrder: body.sortOrder }),
      },
    });
    await audit(req.user!.id, "section.update", "HomepageSection", section.id);
    return ok(res, section);
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/sections/:id", async (req, res, next) => {
  try {
    await prisma.homepageSection.delete({ where: { id: String(req.params.id) } });
    await audit(req.user!.id, "section.delete", "HomepageSection", String(req.params.id));
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/trip-types", async (_req, res, next) => {
  try {
    return ok(res, await prisma.tripType.findMany({ orderBy: { name: "asc" } }));
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/trip-types", async (req, res, next) => {
  try {
    const body = z.object({ name: z.string().min(2), slug: z.string().min(2).optional() }).parse(req.body);
    const type = await prisma.tripType.create({ data: { name: body.name, slug: body.slug || slugify(body.name) } });
    await audit(req.user!.id, "tripType.create", "TripType", type.id);
    return ok(res, type, undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/trip-types/:id", async (req, res, next) => {
  try {
    const body = z.object({ name: z.string().min(2).optional(), slug: z.string().min(2).optional() }).parse(req.body);
    const type = await prisma.tripType.update({
      where: { id: String(req.params.id) },
      data: { ...body, ...(body.name && !body.slug ? { slug: slugify(body.name) } : {}) },
    });
    await audit(req.user!.id, "tripType.update", "TripType", type.id);
    return ok(res, type);
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/trip-types/:id", async (req, res, next) => {
  try {
    await prisma.tripTypeMap.deleteMany({ where: { typeId: String(req.params.id) } });
    await prisma.tripType.delete({ where: { id: String(req.params.id) } });
    await audit(req.user!.id, "tripType.delete", "TripType", String(req.params.id));
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/refunds", async (_req, res, next) => {
  try {
    return ok(
      res,
      await prisma.refund.findMany({
        include: {
          booking: { select: { bookingNumber: true, user: { select: { fullName: true, email: true } }, trip: { select: { title: true } } } },
          payment: { select: { amountPaise: true, status: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    );
  } catch (error) {
    next(error);
  }
});

adminRouter.post("/admin/refunds", async (req, res, next) => {
  try {
    const body = z
      .object({
        bookingId: z.string().uuid(),
        paymentId: z.string().uuid(),
        amountPaise: z.number().int().positive(),
        reason: z.string().optional(),
        status: z.string().min(2).optional(),
      })
      .parse(req.body);
    const refund = await prisma.refund.create({
      data: { ...body, status: body.status ?? "PENDING" },
    });
    await audit(req.user!.id, "refund.create", "Refund", refund.id);
    return ok(res, refund, undefined, 201);
  } catch (error) {
    next(error);
  }
});

adminRouter.patch("/admin/refunds/:id", async (req, res, next) => {
  try {
    const body = z
      .object({
        amountPaise: z.number().int().positive().optional(),
        reason: z.string().optional().nullable(),
        status: z.string().min(2).optional(),
      })
      .parse(req.body);
    const refund = await prisma.refund.update({ where: { id: String(req.params.id) }, data: body });
    await audit(req.user!.id, "refund.update", "Refund", refund.id);
    return ok(res, refund);
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/refunds/:id", async (req, res, next) => {
  try {
    await prisma.refund.delete({ where: { id: String(req.params.id) } });
    await audit(req.user!.id, "refund.delete", "Refund", String(req.params.id));
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/wishlists", async (_req, res, next) => {
  try {
    return ok(
      res,
      await prisma.wishlist.findMany({
        include: {
          user: { select: { fullName: true, email: true } },
          trip: { select: { title: true, slug: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
    );
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/wishlists/:userId/:tripId", async (req, res, next) => {
  try {
    const userId = String(req.params.userId);
    const tripId = String(req.params.tripId);
    await prisma.wishlist.delete({ where: { userId_tripId: { userId, tripId } } });
    await audit(req.user!.id, "wishlist.delete", "Wishlist", `${userId}:${tripId}`);
    return ok(res, { userId, tripId });
  } catch (error) {
    next(error);
  }
});

adminRouter.get("/admin/holds", async (_req, res, next) => {
  try {
    return ok(
      res,
      await prisma.seatHold.findMany({
        include: {
          booking: { select: { bookingNumber: true, status: true, user: { select: { fullName: true } } } },
          batch: { select: { startDate: true, trip: { select: { title: true } } } },
        },
        orderBy: { expiresAt: "asc" },
      }),
    );
  } catch (error) {
    next(error);
  }
});

adminRouter.delete("/admin/holds/:id", async (req, res, next) => {
  try {
    await prisma.seatHold.delete({ where: { id: String(req.params.id) } });
    await audit(req.user!.id, "hold.delete", "SeatHold", String(req.params.id));
    return ok(res, { id: String(req.params.id) });
  } catch (error) {
    next(error);
  }
});
