import { Router } from "express";
import { z } from "zod";
import { notifyAdmins } from "../../lib/notifyAdmins.js";
import { prisma } from "../../lib/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { fail, ok } from "../../utils/apiResponse.js";

export const bookingsRouter = Router();

const bookingSchema = z.object({
  tripId: z.string().uuid(),
  batchId: z.string().uuid(),
  occupancy: z.string().min(2),
  travellers: z
    .array(
      z.object({
        fullName: z.string().min(2),
        email: z.string().email().optional(),
        phone: z.string().optional(),
      }),
    )
    .min(1),
});

async function occupancyPrice(tripId: string, occupancy: string, fallback: number) {
  const pricing = await prisma.tripPricing.findFirst({
    where: { tripId, roomType: { name: occupancy } },
  });
  return pricing?.adultPricePaise ?? fallback;
}

bookingsRouter.post("/bookings/quote", async (req, res, next) => {
  try {
    const body = bookingSchema.pick({ tripId: true, batchId: true, occupancy: true }).extend({
      travellerCount: z.number().int().min(1),
    }).parse(req.body);

    const trip = await prisma.trip.findUnique({ where: { id: body.tripId } });
    const batch = await prisma.departureBatch.findUnique({ where: { id: body.batchId } });
    if (!trip || !batch || batch.tripId !== trip.id) {
      return fail(res, 404, "NOT_FOUND", "Trip or departure not found");
    }
    if (batch.seatsAvailable < body.travellerCount || batch.status === "SOLD_OUT" || batch.status === "CLOSED") {
      return fail(res, 409, "SEATS_UNAVAILABLE", "Not enough seats on this departure");
    }

    const unit = await occupancyPrice(trip.id, body.occupancy, trip.startingPricePaise);
    const subtotal = unit * body.travellerCount;
    const advance = trip.advancePerPersonPaise * body.travellerCount;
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
    const body = bookingSchema.parse(req.body);
    const booking = await prisma.$transaction(async (tx) => {
      const batch = await tx.departureBatch.findUnique({ where: { id: body.batchId } });
      const trip = await tx.trip.findUnique({ where: { id: body.tripId } });
      if (!trip || !batch || batch.tripId !== trip.id) {
        throw Object.assign(new Error("Trip or departure not found"), { status: 404 });
      }
      if (batch.seatsAvailable < body.travellers.length || batch.status === "SOLD_OUT" || batch.status === "CLOSED") {
        throw Object.assign(new Error("Not enough seats on this departure"), { status: 409 });
      }

      await tx.departureBatch.update({
        where: { id: batch.id },
        data: {
          seatsAvailable: { decrement: body.travellers.length },
          status: batch.seatsAvailable - body.travellers.length <= 0 ? "SOLD_OUT" : batch.status,
        },
      });

      const pricing = await tx.tripPricing.findFirst({
        where: { tripId: trip.id, roomType: { name: body.occupancy } },
      });
      const unit = pricing?.adultPricePaise ?? trip.startingPricePaise;
      const subtotal = unit * body.travellers.length;
      const advance = trip.advancePerPersonPaise * body.travellers.length;
      const created = await tx.booking.create({
        data: {
          bookingNumber: `TTD-${Date.now()}`,
          userId: req.user!.id,
          tripId: trip.id,
          batchId: batch.id,
          occupancy: body.occupancy,
          travellerCount: body.travellers.length,
          subtotalPaise: subtotal,
          totalPaise: subtotal,
          payableNowPaise: advance,
          status: "PENDING_PAYMENT",
          travellers: { create: body.travellers },
          history: { create: { toStatus: "PENDING_PAYMENT", note: "Booking created, advance pending" } },
        },
        include: { trip: true, batch: true, travellers: true },
      });
      return created;
    });

    await notifyAdmins("New booking", `${booking.bookingNumber} is waiting for advance payment.`);
    return ok(res, booking, undefined, 201);
  } catch (error) {
    if (error instanceof Error && "status" in error) {
      return fail(res, Number((error as { status: number }).status), "BOOKING_FAILED", error.message);
    }
    next(error);
  }
});

bookingsRouter.post("/bookings/:id/pay-advance", requireAuth, async (req, res, next) => {
  try {
    const bookingId = String(req.params.id);
    const booking = await prisma.booking.findFirst({
      where: { id: bookingId, userId: req.user!.id },
    });
    if (!booking) return fail(res, 404, "BOOKING_NOT_FOUND", "Booking not found");
    if (booking.status !== "PENDING_PAYMENT") {
      return fail(res, 409, "ALREADY_PAID", "Advance is already recorded for this booking");
    }

    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: {
        amountPaidPaise: booking.payableNowPaise,
        status: "PARTIALLY_PAID",
        history: { create: { fromStatus: "PENDING_PAYMENT", toStatus: "PARTIALLY_PAID", note: "Advance recorded" } },
        payments: {
          create: {
            amountPaise: booking.payableNowPaise,
            status: "CAPTURED",
            provider: "manual",
          },
        },
      },
      include: { trip: true, batch: true, travellers: true },
    });
    await notifyAdmins("Advance payment recorded", `${updated.bookingNumber} advance is marked paid.`);
    return ok(res, updated);
  } catch (error) {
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
    if (booking.status !== "PENDING_PAYMENT") {
      return fail(res, 409, "COUPON_NOT_ALLOWED", "Coupon can be applied only before advance payment");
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
    const bookings = await prisma.booking.findMany({
      where: { userId: req.user!.id },
      include: { trip: true, batch: true, travellers: true },
      orderBy: { createdAt: "desc" },
    });
    return ok(res, bookings);
  } catch (error) {
    next(error);
  }
});
