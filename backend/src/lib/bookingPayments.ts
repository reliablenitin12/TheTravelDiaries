import type { BookingStatus, Payment, Prisma } from "@prisma/client";

type PaymentLike = Pick<Payment, "amountPaise" | "status">;

export function capturedPaise(payments: PaymentLike[]) {
  return payments.filter((payment) => payment.status === "CAPTURED").reduce((sum, payment) => sum + payment.amountPaise, 0);
}

export function awaitingPaise(payments: PaymentLike[]) {
  return payments.filter((payment) => payment.status === "PENDING").reduce((sum, payment) => sum + payment.amountPaise, 0);
}

export function remainingPaise(totalPaise: number, receivedPaise: number) {
  return Math.max(totalPaise - receivedPaise, 0);
}

export function nextDuePaise(booking: { payableNowPaise: number; totalPaise: number; payments: PaymentLike[] }) {
  const received = capturedPaise(booking.payments);
  if (received < booking.payableNowPaise) return booking.payableNowPaise - received;
  return remainingPaise(booking.totalPaise, received);
}

export function paymentSummary(booking: { payableNowPaise: number; totalPaise: number; payments: PaymentLike[] }) {
  const receivedPaise = capturedPaise(booking.payments);
  const awaitingConfirmPaise = awaitingPaise(booking.payments);
  return {
    receivedPaise,
    awaitingConfirmPaise,
    pendingPaise: remainingPaise(booking.totalPaise, receivedPaise),
    nextDuePaise: nextDuePaise(booking),
  };
}

export function statusAfterVerifiedPayment(current: BookingStatus, receivedPaise: number, payableNowPaise: number): BookingStatus {
  if (["CANCELLED", "EXPIRED", "COMPLETED", "REFUNDED", "CANCELLATION_REQUESTED", "REFUND_PENDING"].includes(current)) {
    return current;
  }
  if (receivedPaise >= payableNowPaise) return "CONFIRMED";
  if (receivedPaise > 0) return "PARTIALLY_PAID";
  return current === "PAYMENT_FAILED" ? "PENDING_PAYMENT" : current;
}

export async function syncBookingAfterPayment(tx: Prisma.TransactionClient, bookingId: string, note: string) {
  const booking = await tx.booking.findUniqueOrThrow({
    where: { id: bookingId },
    include: { payments: true },
  });
  const receivedPaise = capturedPaise(booking.payments);
  const status = statusAfterVerifiedPayment(booking.status, receivedPaise, booking.payableNowPaise);
  if (receivedPaise >= booking.payableNowPaise) {
    await tx.seatHold.deleteMany({ where: { bookingId } });
  }
  return tx.booking.update({
    where: { id: bookingId },
    data: {
      amountPaidPaise: receivedPaise,
      status,
      ...(status !== booking.status
        ? { history: { create: { fromStatus: booking.status, toStatus: status, note } } }
        : {}),
    },
    include: { trip: true, batch: true, travellers: true, payments: true, user: true },
  });
}
