import { Router } from "express";
import { z } from "zod";
import { expireUnpaidBookings, restoreHeldSeats } from "../../lib/expireBookings.js";
import { prisma } from "../../lib/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { fail, ok } from "../../utils/apiResponse.js";

export const meRouter = Router();

meRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { id: true, email: true, fullName: true, phone: true, status: true },
    });
    if (!user) return fail(res, 404, "USER_NOT_FOUND", "Account not found");
    return ok(res, user);
  } catch (error) {
    next(error);
  }
});

meRouter.patch("/me", requireAuth, async (req, res, next) => {
  try {
    const body = z
      .object({
        fullName: z.string().min(2).optional(),
        phone: z.string().min(10).optional(),
      })
      .parse(req.body);
    if (body.phone) {
      const taken = await prisma.user.findFirst({ where: { phone: body.phone, id: { not: req.user!.id } } });
      if (taken) return fail(res, 409, "PHONE_TAKEN", "An account with this mobile number already exists");
    }
    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: body,
      select: { id: true, email: true, fullName: true, phone: true },
    });
    return ok(res, user);
  } catch (error) {
    next(error);
  }
});

meRouter.get("/me/bookings/:id", requireAuth, async (req, res, next) => {
  try {
    await expireUnpaidBookings();
    const booking = await prisma.booking.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      include: { trip: true, batch: true, travellers: true, payments: true },
    });
    if (!booking) return fail(res, 404, "BOOKING_NOT_FOUND", "Booking not found");
    return ok(res, booking);
  } catch (error) {
    next(error);
  }
});

meRouter.post("/me/bookings/:id/cancel", requireAuth, async (req, res, next) => {
  try {
    await expireUnpaidBookings();
    const booking = await prisma.booking.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!booking) return fail(res, 404, "BOOKING_NOT_FOUND", "Booking not found");
    if (["CANCELLED", "CANCELLATION_REQUESTED", "COMPLETED", "REFUNDED", "EXPIRED"].includes(booking.status)) {
      return fail(res, 409, "CANCEL_NOT_ALLOWED", "This booking cannot be cancelled");
    }

    const waitingPayment = await prisma.payment.findFirst({ where: { bookingId: booking.id, status: "PENDING" } });
    const nextStatus = booking.status === "PENDING_PAYMENT" && !waitingPayment ? "CANCELLED" : "CANCELLATION_REQUESTED";
    const updated = await prisma.$transaction(async (tx) => {
      if (nextStatus === "CANCELLED") {
        await tx.seatHold.deleteMany({ where: { bookingId: booking.id } });
        await restoreHeldSeats(tx, booking.batchId, booking.travellerCount);
      }
      return tx.booking.update({
        where: { id: booking.id },
        data: {
          status: nextStatus,
          history: { create: { fromStatus: booking.status, toStatus: nextStatus, note: "Customer cancellation" } },
        },
        include: { trip: true, batch: true },
      });
    });
    return ok(res, updated);
  } catch (error) {
    next(error);
  }
});
