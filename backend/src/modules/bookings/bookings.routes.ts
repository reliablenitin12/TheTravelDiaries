import { Prisma } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { advanceForTravellers } from "../../lib/advance.js";
import { expireUnpaidBookings, seatHoldExpiry } from "../../lib/expireBookings.js";
import { loadCmsSettings } from "../../lib/cms.js";
import { notifyAdmins } from "../../lib/notifyAdmins.js";
import { prisma } from "../../lib/prisma.js";
import { paymentSummary } from "../../lib/bookingPayments.js";
import { isUpiId, upiIntents } from "../../lib/upi.js";
import { requireAuth } from "../../middleware/auth.js";
import { fail, ok } from "../../utils/apiResponse.js";

export const bookingsRouter = Router();

const phoneSchema = z
  .string()
  .trim()
  .optional()
  .refine((value) => !value || /^[6-9]\d{9}$/.test(value), "Enter a 10-digit Indian mobile number");

const bookingSchema = z.object({
  tripId: z.string().uuid(),
  batchId: z.string().uuid(),
  occupancy: z.string().trim().min(2).max(40),
  travellers: z
    .array(
      z.object({
        fullName: z.string().trim().min(2).max(80),
        email: z.string().email().optional(),
        phone: phoneSchema,
      }),
    )
    .min(1)
    .max(20),
});

const paySchema = z.object({
  provider: z.enum(["phonepe", "upi", "manual"]).default("phonepe"),
  upiReference: z
    .string()
    .trim()
    .min(6)
    .max(40)
    .regex(/^[A-Za-z0-9]+$/, "Enter the UPI reference from your payment app"),
  amountPaise: z.number().int().positive().optional(),
});

async function occupancyPrice(tripId: string, occupancy: string, fallback: number) {
  const pricing = await prisma.tripPricing.findFirst({
    where: { tripId, roomType: { name: occupancy } },
  });
  return pricing?.adultPricePaise ?? fallback;
}

function bookableBatch(status: string) {
  return status === "OPEN" || status === "FILLING_FAST";
}

bookingsRouter.post("/bookings/quote", async (req, res, next) => {
  try {
    await expireUnpaidBookings();
    const body = bookingSchema.pick({ tripId: true, batchId: true, occupancy: true }).extend({
      travellerCount: z.number().int().min(1).max(20),
    }).parse(req.body);

    const trip = await prisma.trip.findUnique({ where: { id: body.tripId } });
    const batch = await prisma.departureBatch.findUnique({ where: { id: body.batchId } });
    if (!trip || trip.status !== "PUBLISHED" || !batch || batch.tripId !== trip.id) {
      return fail(res, 404, "NOT_FOUND", "Trip or departure not found");
    }
    if (!bookableBatch(batch.status) || batch.seatsAvailable < body.travellerCount) {
      return fail(res, 409, "SEATS_UNAVAILABLE", "Not enough seats on this departure");
    }

    const unit = await occupancyPrice(trip.id, body.occupancy, trip.startingPricePaise);
    const subtotal = unit * body.travellerCount;
    const advance = advanceForTravellers(unit, body.travellerCount);
    return ok(res, {
      travellerCount: body.travellerCount,
      occupancy: body.occupancy,
      unitPricePaise: unit,
      subtotalPaise: subtotal,
      advancePaise: advance,
      remainingPaise: subtotal - advance,
      seatsAvailable: batch.seatsAvailable,
    });
  } catch (error) {
    next(error);
  }
});

bookingsRouter.post("/bookings", requireAuth, async (req, res, next) => {
  try {
    await expireUnpaidBookings();
    const body = bookingSchema.parse(req.body);
    const booking = await prisma.$transaction(async (tx) => {
      const batch = await tx.departureBatch.findUnique({ where: { id: body.batchId } });
      const trip = await tx.trip.findUnique({ where: { id: body.tripId } });
      if (!trip || trip.status !== "PUBLISHED" || !batch || batch.tripId !== trip.id) {
        throw Object.assign(new Error("Trip or departure not found"), { status: 404 });
      }
      const reserved = await tx.departureBatch.updateMany({
        where: {
          id: batch.id,
          tripId: trip.id,
          status: { in: ["OPEN", "FILLING_FAST"] },
          seatsAvailable: { gte: body.travellers.length },
        },
        data: { seatsAvailable: { decrement: body.travellers.length } },
      });
      if (reserved.count !== 1) {
        throw Object.assign(new Error("Not enough seats on this departure"), { status: 409 });
      }
      const updatedBatch = await tx.departureBatch.findUnique({ where: { id: batch.id } });
      const seatsLeft = updatedBatch?.seatsAvailable ?? 0;
      await tx.departureBatch.update({
        where: { id: batch.id },
        data: { status: seatsLeft <= 0 ? "SOLD_OUT" : seatsLeft <= 3 ? "FILLING_FAST" : (updatedBatch?.status ?? batch.status) },
      });

      const pricing = await tx.tripPricing.findFirst({
        where: { tripId: trip.id, roomType: { name: body.occupancy } },
      });
      const unit = pricing?.adultPricePaise ?? trip.startingPricePaise;
      const subtotal = unit * body.travellers.length;
      const advance = advanceForTravellers(unit, body.travellers.length);
      const created = await tx.booking.create({
        data: {
          bookingNumber: `TTD-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
          userId: req.user!.id,
          tripId: trip.id,
          batchId: batch.id,
          occupancy: body.occupancy,
          travellerCount: body.travellers.length,
          subtotalPaise: subtotal,
          totalPaise: subtotal,
          payableNowPaise: advance,
          status: "PENDING_PAYMENT",
          travellers: {
            create: body.travellers.map((traveller) => ({
              fullName: traveller.fullName,
              email: traveller.email,
              phone: traveller.phone || null,
            })),
          },
          history: { create: { toStatus: "PENDING_PAYMENT", note: "Seat held, ₹1 payment pending" } },
          hold: { create: { batchId: batch.id, seats: body.travellers.length, expiresAt: seatHoldExpiry() } },
        },
        include: { trip: true, batch: true, travellers: true, hold: true },
      });
      return created;
    });

    await notifyAdmins("New booking", `${booking.bookingNumber} is waiting for the ₹1 seat payment.`);
    return ok(res, booking, undefined, 201);
  } catch (error) {
    if (error instanceof Error && "status" in error) {
      return fail(res, Number((error as { status: number }).status), "BOOKING_FAILED", error.message);
    }
    next(error);
  }
});

bookingsRouter.get("/bookings/:id/payment", requireAuth, async (req, res, next) => {
  try {
    await expireUnpaidBookings();
    const booking = await prisma.booking.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      include: { trip: true, batch: true, travellers: true, payments: { orderBy: { createdAt: "asc" } }, hold: true },
    });
    if (!booking) return fail(res, 404, "BOOKING_NOT_FOUND", "Booking not found");
    const settings = await loadCmsSettings();
    const upiId = (settings.upiId || "").trim();
    const ready = isUpiId(upiId);
    const summary = paymentSummary(booking);
    const amountPaise = summary.nextDuePaise || booking.payableNowPaise;
    return ok(res, {
      booking,
      amountPaise,
      ...summary,
      upiId: ready ? upiId : "",
      payeeName: settings.brandName || "The Travel Diaries",
      intents: ready
        ? upiIntents({
            upiId,
            payeeName: settings.brandName || "The Travel Diaries",
            amountPaise,
            bookingNumber: booking.bookingNumber,
          })
        : null,
    });
  } catch (error) {
    next(error);
  }
});

bookingsRouter.post("/bookings/:id/pay-advance", requireAuth, async (req, res, next) => {
  try {
    await expireUnpaidBookings();
    const bookingId = String(req.params.id);
    const body = paySchema.parse(req.body ?? {});
    const booking = await prisma.booking.findFirst({
      where: { id: bookingId, userId: req.user!.id },
      include: { payments: true, hold: true },
    });
    if (!booking) return fail(res, 404, "BOOKING_NOT_FOUND", "Booking not found");
    if (booking.status === "EXPIRED") {
      return fail(res, 409, "HOLD_EXPIRED", "This seat hold expired. Please book again.");
    }
    if (!["PENDING_PAYMENT", "PARTIALLY_PAID", "CONFIRMED"].includes(booking.status)) {
      return fail(res, 409, "PAYMENT_NOT_ALLOWED", "This booking cannot accept another payment");
    }

    const existing = booking.payments.find((payment) => payment.providerPaymentId === body.upiReference);
    if (existing) {
      const current = await prisma.booking.findFirst({
        where: { id: booking.id },
        include: { trip: true, batch: true, travellers: true, payments: { orderBy: { createdAt: "asc" } } },
      });
      return ok(res, current);
    }

    const settings = await loadCmsSettings();
    if (!isUpiId(settings.upiId || "")) {
      return fail(res, 409, "PAYMENT_NOT_READY", "UPI payment is not ready yet. Super Admin needs to add the business UPI ID.");
    }

    if (booking.payments.some((payment) => payment.status === "PENDING")) {
      return fail(res, 409, "PAYMENT_AWAITING_CONFIRMATION", "A payment is already waiting for Super Admin confirmation");
    }

    const summary = paymentSummary(booking);
    const amountPaise = body.amountPaise ?? summary.nextDuePaise;
    if (amountPaise <= 0) return fail(res, 409, "NOTHING_DUE", "This booking has no pending amount");
    if (amountPaise > summary.pendingPaise) {
      return fail(res, 409, "AMOUNT_TOO_HIGH", "Enter an amount up to the pending trip amount");
    }

    const duplicate = await prisma.payment.findUnique({ where: { providerPaymentId: body.upiReference } });
    if (duplicate) return fail(res, 409, "UPI_REFERENCE_USED", "This UPI reference is already used on another booking");

    const updated = await prisma.$transaction(async (tx) => {
      if (booking.hold) {
        await tx.seatHold.update({
          where: { bookingId: booking.id },
          data: { expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
        });
      }
      return tx.booking.update({
        where: { id: booking.id },
        data: {
          history: {
            create: {
              fromStatus: booking.status,
              toStatus: booking.status,
              note: `Payment submitted via ${body.provider}. Waiting for Super Admin confirmation.`,
            },
          },
          payments: {
            create: {
              amountPaise,
              status: "PENDING",
              provider: body.provider,
              providerPaymentId: body.upiReference,
              rawPayload: { upiReference: body.upiReference, provider: body.provider, amountPaise },
            },
          },
        },
        include: { trip: true, batch: true, travellers: true, payments: { orderBy: { createdAt: "asc" } } },
      });
    });
    await notifyAdmins(
      "Payment submitted",
      `${updated.bookingNumber}: ${body.upiReference} for ₹${(amountPaise / 100).toFixed(2)}. Confirm after checking PhonePe.`,
    );
    return ok(res, updated);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return fail(res, 409, "UPI_REFERENCE_USED", "This UPI reference is already used on another booking");
    }
    next(error);
  }
});

bookingsRouter.post("/bookings/:id/coupon", requireAuth, async (req, res, next) => {
  try {
    const { code } = z.object({ code: z.string().min(3) }).parse(req.body);
    const booking = await prisma.booking.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!booking) return fail(res, 404, "BOOKING_NOT_FOUND", "Booking not found");
    const waitingPayment = await prisma.payment.findFirst({ where: { bookingId: booking.id, status: "PENDING" } });
    if (booking.status !== "PENDING_PAYMENT" || waitingPayment) {
      return fail(res, 409, "COUPON_NOT_ALLOWED", "Coupon can be applied only before the seat payment");
    }

    const coupon = await prisma.coupon.findUnique({ where: { code: code.toUpperCase() } });
    const now = new Date();
    if (!coupon || !coupon.isActive) return fail(res, 404, "COUPON_INVALID", "Coupon is not valid");
    if (coupon.startsAt && coupon.startsAt > now) return fail(res, 409, "COUPON_INACTIVE", "Coupon is not active yet");
    if (coupon.endsAt && coupon.endsAt < now) return fail(res, 409, "COUPON_EXPIRED", "Coupon has expired");
    if (coupon.maxRedemptions && coupon.redeemedCount >= coupon.maxRedemptions) {
      return fail(res, 409, "COUPON_EXHAUSTED", "Coupon has no remaining uses");
    }

    const discount = coupon.amountOffPaise
      ? coupon.amountOffPaise
      : Math.round((booking.subtotalPaise * (coupon.percentOff ?? 0)) / 100);
    const total = Math.max(booking.subtotalPaise - discount, booking.payableNowPaise);
    const updated = await prisma.$transaction(async (tx) => {
      if (booking.couponId && booking.couponId !== coupon.id) {
        await tx.coupon.update({
          where: { id: booking.couponId },
          data: { redeemedCount: { decrement: 1 } },
        });
      }
      if (booking.couponId !== coupon.id) {
        await tx.coupon.update({
          where: { id: coupon.id },
          data: { redeemedCount: { increment: 1 } },
        });
      }
      return tx.booking.update({
        where: { id: booking.id },
        data: {
          couponId: coupon.id,
          discountPaise: discount,
          totalPaise: total,
        },
        include: { trip: true, batch: true },
      });
    });
    return ok(res, updated);
  } catch (error) {
    next(error);
  }
});

bookingsRouter.get("/me/bookings", requireAuth, async (req, res, next) => {
  try {
    await expireUnpaidBookings();
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user!.id },
      include: { trip: true, batch: true, travellers: true, payments: true },
      orderBy: { createdAt: "desc" },
    });
    return ok(res, bookings);
  } catch (error) {
    next(error);
  }
});
