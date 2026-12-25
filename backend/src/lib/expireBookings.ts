import type { DepartureStatus, Prisma } from "@prisma/client";
import { prisma } from "./prisma.js";

const HOLD_MS = 30 * 60 * 1000;

export function seatHoldExpiry(from = new Date()) {
  return new Date(from.getTime() + HOLD_MS);
}

export function statusAfterSeatRestore(current: string, seatsAvailable: number): DepartureStatus {
  if (seatsAvailable <= 0) return "SOLD_OUT";
  if (current === "SOLD_OUT" || current === "FILLING_FAST") {
    return seatsAvailable <= 3 ? "FILLING_FAST" : "OPEN";
  }
  return current as DepartureStatus;
}

export async function restoreHeldSeats(tx: Prisma.TransactionClient, batchId: string, seats: number) {
  const batch = await tx.departureBatch.update({
    where: { id: batchId },
    data: { seatsAvailable: { increment: seats } },
  });
  const status = statusAfterSeatRestore(batch.status, batch.seatsAvailable);
  if (status !== batch.status) {
    return tx.departureBatch.update({ where: { id: batch.id }, data: { status } });
  }
  return batch;
}

export function bookingHoldsSeats(status: string) {
  return ["PENDING_PAYMENT", "PARTIALLY_PAID", "CONFIRMED", "PAYMENT_FAILED", "CANCELLATION_REQUESTED", "REFUND_PENDING"].includes(status);
}

export async function expireUnpaidBookings() {
  const cutoff = new Date(Date.now() - HOLD_MS);
  const expired = await prisma.booking.findMany({
    where: {
      status: "PENDING_PAYMENT",
      OR: [{ hold: { expiresAt: { lt: new Date() } } }, { hold: null, createdAt: { lt: cutoff } }],
    },
    select: { id: true, batchId: true, travellerCount: true, payments: { select: { status: true } } },
  });

  for (const booking of expired) {
    if (booking.payments.some((payment) => payment.status === "PENDING")) continue;
    await prisma.$transaction(async (tx) => {
      const current = await tx.booking.findUnique({ where: { id: booking.id }, include: { payments: true } });
      if (!current || current.status !== "PENDING_PAYMENT") return;
      if (current.payments.some((payment) => payment.status === "PENDING")) return;
      await tx.seatHold.deleteMany({ where: { bookingId: booking.id } });
      await restoreHeldSeats(tx, booking.batchId, booking.travellerCount);
      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: "EXPIRED",
          history: { create: { fromStatus: "PENDING_PAYMENT", toStatus: "EXPIRED", note: "Seat hold expired before payment" } },
        },
      });
    });
  }
}
