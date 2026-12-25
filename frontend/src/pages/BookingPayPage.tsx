import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, Navigate, useParams } from "react-router-dom";
import QRCode from "qrcode";
import { SiteField } from "../components/forms/SiteField";
import { PageLoader } from "../components/motion/PageLoader";
import { getUser } from "../lib/auth";
import { getApiErrorMessage } from "../lib/apiError";
import { formatDate, formatInr } from "../lib/money";
import { notifyError, notifyInfo, notifySuccess } from "../lib/notify";
import { isPhonePeMobile, openPhonePeApp } from "../lib/phonepe";
import { getBookingPayment, payAdvance } from "../services/api";

function PaymentQr({ value }: { value: string }) {
  const [src, setSrc] = useState("");

  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(value, { margin: 1, width: 220 }).then((url) => {
      if (active) setSrc(url);
    });
    return () => {
      active = false;
    };
  }, [value]);

  if (!src) return <p className="text-sm text-slate-600">Preparing PhonePe QR…</p>;
  return <img src={src} alt="PhonePe payment QR" className="mx-auto h-52 w-52 rounded-xl border bg-white p-2" />;
}

function paymentLabel(status: string) {
  if (status === "CAPTURED") return "Received";
  if (status === "PENDING") return "Waiting for confirmation";
  if (status === "FAILED") return "Not received";
  return status;
}

export function BookingPayPage() {
  const { id = "" } = useParams();
  const user = getUser();
  const checkout = useQuery({
    queryKey: ["booking-payment", id],
    queryFn: () => getBookingPayment(id),
    enabled: Boolean(user && id),
    refetchInterval: 8000,
  });
  const [message, setMessage] = useState("");

  const payment = useMutation({
    mutationFn: (payload: { upiReference: string; amountPaise: number }) => payAdvance(id, { provider: "phonepe", ...payload }),
    onSuccess: () => {
      setMessage("Payment submitted. Super Admin will confirm after checking PhonePe.");
      notifySuccess("Payment submitted for confirmation");
      void checkout.refetch();
    },
    onError: (error) => {
      const text = getApiErrorMessage(error, "Could not submit this payment. Check the UPI reference and try again.");
      setMessage(text);
      notifyError(text);
    },
  });

  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(`/booking/${id}`)}`} replace />;
  if (checkout.isLoading) return <PageLoader label="Loading booking…" />;
  if (checkout.isError || !checkout.data) {
    return (
      <main className="site-wrap max-w-xl py-16">
        <p>This booking could not be loaded.</p>
        <Link to="/account" className="mt-4 inline-block text-ocean">
          Open your account
        </Link>
      </main>
    );
  }

  const { booking, amountPaise, upiId, intents } = checkout.data;
  const payments = booking.payments ?? [];
  const receivedPaise = checkout.data.receivedPaise ?? booking.amountPaidPaise;
  const pendingPaise = checkout.data.pendingPaise ?? Math.max(booking.totalPaise - receivedPaise, 0);
  const waitingConfirm = payments.some((item) => item.status === "PENDING");
  const seatConfirmed = ["CONFIRMED", "PARTIALLY_PAID", "COMPLETED"].includes(booking.status);
  const canPay = !waitingConfirm && pendingPaise > 0 && !["EXPIRED", "CANCELLED", "REFUNDED"].includes(booking.status);

  function openPhonePe() {
    const href = intents?.phonepe;
    if (!href) {
      notifyError("UPI payment is not ready yet. Ask Super Admin to add the business UPI ID.");
      return;
    }
    if (!isPhonePeMobile()) {
      notifyInfo("Safari on this computer cannot open PhonePe. Scan the QR with PhonePe, or pay to the UPI ID in the app.");
      setMessage("Scan the QR with PhonePe, or copy the UPI ID and pay in the PhonePe app.");
      return;
    }
    openPhonePeApp(href);
  }

  async function copyUpiId() {
    if (!upiId) return;
    try {
      await navigator.clipboard.writeText(upiId);
      notifySuccess("UPI ID copied");
    } catch {
      notifyError("Could not copy the UPI ID. Enter it in PhonePe manually.");
    }
  }

  function onConfirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const upiReference = String(form.get("upiReference") || "").trim();
    if (amountPaise <= 0) {
      setMessage("This booking has no pending amount.");
      notifyError("This booking has no pending amount.");
      return;
    }
    if (!/^[A-Za-z0-9]{6,40}$/.test(upiReference)) {
      setMessage("Enter the UPI reference from PhonePe. Example: 123456789012");
      notifyError("Enter the UPI reference from PhonePe.");
      return;
    }
    payment.mutate({ upiReference, amountPaise });
  }

  return (
    <main className="site-wrap max-w-xl py-12">
      <p className="text-sm text-ocean">{booking.bookingNumber}</p>
      <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl">
        {waitingConfirm
          ? "Payment submitted"
          : seatConfirmed && pendingPaise <= 0
            ? "Booking confirmed"
            : receivedPaise === 0
              ? `Pay ${formatInr(amountPaise)} to book your seat`
              : `Pay ${formatInr(amountPaise)}`}
      </h1>
      <section className="site-card mt-6 p-5">
        <h2 className="text-2xl">{booking.trip.title}</h2>
        <p className="mt-2 text-sm text-slate-600">
          {formatDate(booking.batch.startDate)} · {booking.occupancy} · {booking.travellerCount} traveller
          {booking.travellerCount === 1 ? "" : "s"}
        </p>
        <p className="mt-3 text-sm">
          Trip total {formatInr(booking.totalPaise)} · Received {formatInr(receivedPaise)} · Pending {formatInr(pendingPaise)}
        </p>
        {booking.travellers?.length ? (
          <ul className="mt-3 list-disc pl-5 text-sm">
            {booking.travellers.map((traveller) => (
              <li key={`${traveller.fullName}-${traveller.phone ?? ""}`}>
                {traveller.fullName}
                {traveller.phone ? ` · ${traveller.phone}` : ""}
              </li>
            ))}
          </ul>
        ) : null}
        {payments.length ? (
          <ul className="mt-3 space-y-1 text-sm">
            {payments.map((item, index) => (
              <li key={item.id ?? `${item.providerPaymentId}-${index}`}>
                {formatInr(item.amountPaise)} · {item.providerPaymentId || "No UPI reference"} · {paymentLabel(item.status)}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {booking.status === "EXPIRED" ? (
        <section className="site-card mt-6 p-5">
          <p>This seat hold expired. Please book the trip again.</p>
          <Link to={`/trips/${booking.trip.slug}`} className="mt-4 inline-block text-ocean">
            Back to trip
          </Link>
        </section>
      ) : waitingConfirm ? (
        <section className="site-card mt-6 p-5">
          <p className="text-lg text-ocean">Waiting for Super Admin to confirm this payment.</p>
          <p className="mt-2 text-sm text-slate-600">Your UPI reference is saved on this booking. The seat is confirmed only after the payment is received.</p>
          <Link to="/account" className="mt-4 inline-block text-ocean">
            View your bookings
          </Link>
        </section>
      ) : canPay ? (
        <section className="site-card mt-6 p-5">
          <p className="text-sm text-slate-600">
            Pay the amount shown with PhonePe, then enter the UPI reference. Super Admin will confirm after checking the payment.
          </p>
          {upiId ? (
            <div className="mt-3 space-y-3">
              <p className="text-sm">
                Pay to UPI ID <strong>{upiId}</strong>
              </p>
              <button type="button" className="btn btn-ghost" onClick={() => void copyUpiId()}>
                Copy UPI ID
              </button>
              {intents?.upi ? <PaymentQr value={intents.upi} /> : null}
              <p className="text-sm text-slate-600">Open PhonePe, scan this QR, or pay to the UPI ID above.</p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-red-700">UPI payment is not ready yet. Super Admin needs to add the business UPI ID in settings.</p>
          )}
          <div className="mt-4 grid gap-2">
            <button type="button" className="btn btn-primary btn-block" onClick={openPhonePe}>
              Pay with PhonePe
            </button>
          </div>
          <form onSubmit={onConfirm} className="mt-5 space-y-3">
            <p className="text-sm">
              Amount to pay: <strong>{formatInr(amountPaise)}</strong>
            </p>
            <SiteField label="UPI reference after payment" required hint="Copy this from PhonePe after you pay. Example: 123456789012">
              <input
                name="upiReference"
                required
                minLength={6}
                maxLength={40}
                placeholder="Example: 123456789012"
                className="input"
              />
            </SiteField>
            <button type="submit" disabled={payment.isPending} className="btn btn-secondary btn-block">
              {payment.isPending ? "Submitting…" : "I have paid"}
            </button>
          </form>
        </section>
      ) : (
        <section className="site-card mt-6 p-5">
          <p className="text-lg text-ocean">Your seat is booked.</p>
          <p className="mt-2 text-sm text-slate-600">Received {formatInr(receivedPaise)}. Pending {formatInr(pendingPaise)}.</p>
          <Link to="/account" className="mt-4 inline-block text-ocean">
            View your bookings
          </Link>
        </section>
      )}
      {message && <p className="mt-4 text-sm text-ocean">{message}</p>}
    </main>
  );
}
