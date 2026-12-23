import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { PageLoader } from "../components/motion/PageLoader";
import { Reveal } from "../components/motion/Reveal";
import { TripCardView } from "../components/trips/TripCardView";
import { getUser } from "../lib/auth";
import { notifyError, notifyInfo, notifySuccess } from "../lib/notify";
import { formatDate, formatInr } from "../lib/money";
import { rememberTrip } from "../lib/recent";
import { addWishlist, applyCoupon, createBooking, getPublicSettings, getTrip, payAdvance, quoteBooking } from "../services/api";

export function TripDetailPage() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const tripQuery = useQuery({ queryKey: ["trip", slug], queryFn: () => getTrip(slug) });
  const settings = useQuery({ queryKey: ["settings"], queryFn: getPublicSettings });
  const trip = tripQuery.data;
  const [batchId, setBatchId] = useState("");
  const [occupancy, setOccupancy] = useState("Triple");
  const [count, setCount] = useState(1);
  const [message, setMessage] = useState("");
  const [bookingId, setBookingId] = useState("");
  const [coupon, setCoupon] = useState("");

  const selectedBatch = useMemo(() => {
    const chosen = trip?.departures.find((batch) => batch.id === batchId);
    if (chosen) return chosen;
    return (
      trip?.departures.find((batch) => batch.seatsAvailable > 0 && batch.status !== "SOLD_OUT") ?? trip?.departures[0]
    );
  }, [trip, batchId]);
  const soldOut = !selectedBatch || selectedBatch.seatsAvailable < 1 || selectedBatch.status === "SOLD_OUT";

  const quote = useQuery({
    queryKey: ["quote", trip?.id, selectedBatch?.id, occupancy, count],
    queryFn: () =>
      quoteBooking({
        tripId: trip!.id,
        batchId: selectedBatch!.id,
        occupancy,
        travellerCount: count,
      }),
    enabled: Boolean(trip && selectedBatch && !soldOut),
  });

  useEffect(() => {
    if (trip?.slug) rememberTrip(trip.slug);
  }, [trip?.slug]);

  const booking = useMutation({
    mutationFn: createBooking,
    onSuccess: (data) => {
      setBookingId(data.id);
      setMessage(`Booking ${data.bookingNumber} created. Advance due: ${formatInr(data.payableNowPaise)}.`);
      notifySuccess(`Booking ${data.bookingNumber} created successfully`);
    },
    onError: () => {
      setMessage("Could not create booking. Check seats, log in, and try again.");
      notifyError("Could not create booking. Check seats, log in, and try again.");
    },
  });

  const payment = useMutation({
    mutationFn: payAdvance,
    onSuccess: (data) => {
      setMessage(`Advance recorded for ${data.bookingNumber}. Remaining amount is due before departure.`);
      notifySuccess("Advance payment recorded successfully");
      navigate("/account");
    },
    onError: () => {
      setMessage("Could not record the advance. Open your account and try again.");
      notifyError("Could not record the advance. Open your account and try again.");
    },
  });

  const couponMutation = useMutation({
    mutationFn: () => applyCoupon(bookingId, coupon),
    onSuccess: (data) => {
      setMessage(`Coupon applied. New total ${formatInr(data.totalPaise)}.`);
      notifySuccess("Coupon applied successfully");
    },
    onError: () => {
      setMessage("Coupon could not be applied. Check the code and try again.");
      notifyError("Coupon could not be applied. Check the code and try again.");
    },
  });

  function onBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!getUser()) {
      notifyInfo("Please login to reserve this trip");
      navigate("/login");
      return;
    }
    if (!trip || !selectedBatch || soldOut) {
      setMessage("This departure has no seats left.");
      notifyError("This departure has no seats left.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const travellers = Array.from({ length: count }, (_, index) => ({
      fullName: String(form.get(`name-${index}`)),
      phone: String(form.get(`phone-${index}`) || ""),
    }));
    booking.mutate({
      tripId: trip.id,
      batchId: selectedBatch.id,
      occupancy,
      travellers,
    });
  }

  async function onShare() {
    if (!trip) return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: trip.title, text: trip.summary, url });
        notifySuccess("Trip shared successfully");
        return;
      }
      await navigator.clipboard.writeText(url);
      setMessage("Trip link copied.");
      notifySuccess("Trip link copied");
    } catch {
      setMessage("Could not share this trip.");
      notifyError("Could not share this trip.");
    }
  }

  if (tripQuery.isLoading) return <PageLoader label="Loading trip…" />;
  if (tripQuery.isError || !trip) return <p className="px-5 py-16">Trip not found.</p>;

  const gallery = trip.images.length ? trip.images : trip.heroImageUrl ? [{ id: "hero", url: trip.heroImageUrl, alt: trip.title }] : [];

  return (
    <main>
      <section className="relative h-[48vh] overflow-hidden bg-navy">
        {trip.heroImageUrl && (
          <img src={trip.heroImageUrl} alt={trip.title} className="hero-kenburns h-full w-full object-cover opacity-70" />
        )}
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-6xl px-5 py-8 text-white">
          <p className="text-sm uppercase tracking-[0.18em]">{trip.destination.name}</p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl">{trip.title}</h1>
          {trip.rating && (
            <p className="mt-2 text-sm">
              {trip.rating} · {trip.reviewCount} {trip.reviewCount === 1 ? "review" : "reviews"}
            </p>
          )}
        </div>
      </section>

      {gallery.length > 1 && (
        <div className="mx-auto grid max-w-6xl grid-cols-3 gap-2 px-5 pt-4">
          {gallery.slice(0, 3).map((image) => (
            <img key={image.id} src={image.url} alt={image.alt ?? trip.title} className="h-28 w-full object-cover md:h-40" />
          ))}
        </div>
      )}

      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 lg:grid-cols-[1.4fr_0.8fr]">
        <Reveal>
        <div>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="border bg-white p-3 text-sm">
              Pickup / drop
              <br />
              <strong>
                {trip.pickupLocation} → {trip.dropLocation}
              </strong>
            </div>
            <div className="border bg-white p-3 text-sm">
              Duration
              <br />
              <strong>
                {trip.durationNights}N/{trip.durationDays}D
              </strong>
            </div>
            <div className="border bg-white p-3 text-sm">
              Age
              <br />
              <strong>
                {trip.minAge}-{trip.maxAge}
              </strong>
            </div>
            <div className="border bg-white p-3 text-sm">
              Group
              <br />
              <strong>Up to {trip.maxGroupSize}</strong>
            </div>
          </div>
          <div className="no-print mt-6 flex flex-wrap gap-3 text-sm">
            <button type="button" className="border px-3 py-2" onClick={onShare}>
              Share trip
            </button>
            <button
              type="button"
              className="border px-3 py-2"
              onClick={() => {
                notifyInfo("Itinerary ready to print");
                window.print();
              }}
            >
              Print itinerary
            </button>
          </div>
          <p className="mt-8 text-lg leading-8">{trip.description}</p>

          {trip.highlights?.length > 0 && (
            <>
              <h2 className="mt-10 text-2xl">Highlights</h2>
              <ul className="mt-3 list-disc pl-5">
                {trip.highlights.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          )}

          <h2 className="mt-10 text-2xl">Itinerary</h2>
          <div className="mt-4 space-y-3">
            {trip.itinerary.map((day) => (
              <details key={day.id} className="border bg-white p-4" open={day.dayNumber === 1}>
                <summary className="cursor-pointer font-medium">
                  Day {day.dayNumber}: {day.title}
                </summary>
                {day.imageUrl ? <img src={day.imageUrl} alt="" className="mt-3 h-36 w-full object-cover" /> : null}
                <p className="mt-2 text-sm text-slate-600">{day.description}</p>
                <p className="mt-2 text-sm">
                  Meals: {day.meals} · Stay: {day.accommodation}
                </p>
              </details>
            ))}
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div>
              <h2 className="text-2xl">Inclusions</h2>
              <ul className="mt-3 list-disc pl-5 text-sm">
                {trip.inclusions.map((item) => (
                  <li key={item.id}>{item.label}</li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-2xl">Exclusions</h2>
              <ul className="mt-3 list-disc pl-5 text-sm">
                {trip.exclusions.map((item) => (
                  <li key={item.id}>{item.label}</li>
                ))}
              </ul>
            </div>
          </div>

          {trip.thingsToCarry && (
            <>
              <h2 className="mt-10 text-2xl">Things to carry</h2>
              <p className="mt-3 text-slate-600">{trip.thingsToCarry}</p>
            </>
          )}

          {trip.cancellationPolicy && (
            <>
              <h2 className="mt-10 text-2xl">Cancellation</h2>
              <p className="mt-3 text-slate-600">{trip.cancellationPolicy}</p>
            </>
          )}

          <h2 className="mt-10 text-2xl">Trip FAQs</h2>
          <div className="mt-4 space-y-3">
            {trip.faqs.map((faq) => (
              <details key={faq.id} className="border bg-white p-4">
                <summary className="cursor-pointer font-medium">{faq.question}</summary>
                <p className="mt-2 text-sm text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>

          <h2 className="mt-10 text-2xl">Reviews</h2>
          <div className="mt-4 space-y-3">
            {trip.reviews.length === 0 && <p className="text-sm text-slate-500">No published reviews yet.</p>}
            {trip.reviews.map((review) => (
              <article key={review.id} className="border bg-white p-4">
                <p>{review.body}</p>
                <p className="mt-2 text-sm text-slate-500">
                  {review.user.fullName} · {review.rating}/5
                </p>
              </article>
            ))}
          </div>
        </div>
        </Reveal>

        <motion.aside
          id="book"
          className="no-print h-fit border bg-white p-5 lg:sticky lg:top-24"
          initial={reduce ? false : { opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <p className="text-sm text-slate-500">Starting from</p>
          <p className="text-3xl">{formatInr(quote.data?.unitPricePaise ?? trip.startingPricePaise)}</p>
          {trip.compareAtPricePaise && trip.compareAtPricePaise > trip.startingPricePaise ? (
            <p className="text-sm text-slate-500">
              <span className="line-through">{formatInr(trip.compareAtPricePaise)}</span> · Save {formatInr(trip.compareAtPricePaise - trip.startingPricePaise)}
            </p>
          ) : null}
          {trip.badge ? <p className="mt-1 text-xs uppercase tracking-[0.16em] text-ocean">{trip.badge}</p> : null}
          <p className="mt-1 text-sm">Advance {formatInr(trip.advancePerPersonPaise)} per person</p>
          {quote.data && (
            <p className="mt-2 text-sm text-slate-600">
              Total {formatInr(quote.data.subtotalPaise)} · Remaining {formatInr(quote.data.remainingPaise)}
            </p>
          )}
          {quote.isError && <p className="mt-2 text-sm text-red-700">Could not price this departure.</p>}
          <div className="mt-4 space-y-2">
            {trip.departures.length === 0 && <p className="text-sm text-slate-500">No upcoming departures.</p>}
            {trip.departures.map((batch) => (
              <button
                key={batch.id}
                type="button"
                onClick={() => setBatchId(batch.id)}
                className={`w-full border p-3 text-left text-sm ${selectedBatch?.id === batch.id ? "border-ocean bg-mist" : ""}`}
              >
                <strong>
                  {formatDate(batch.startDate)} to {formatDate(batch.endDate)}
                </strong>
                <span className="mt-1 block text-slate-500">
                  {batch.pickupLocation} · {batch.seatsAvailable} seats · {batch.status.replace("_", " ")}
                </span>
              </button>
            ))}
          </div>
          <form onSubmit={onBook} className="mt-5 space-y-3">
            <label className="block text-sm">
              Occupancy
              <select className="mt-1 w-full border px-3 py-2" value={occupancy} onChange={(event) => setOccupancy(event.target.value)}>
                {(trip.pricing.length ? trip.pricing : [{ roomType: { name: "Triple" } }, { roomType: { name: "Double" } }, { roomType: { name: "Quad" } }]).map(
                  (item) => (
                    <option key={item.roomType.name}>{item.roomType.name}</option>
                  ),
                )}
              </select>
            </label>
            <label className="block text-sm">
              Travellers
              <input
                type="number"
                min={1}
                max={Math.max(selectedBatch?.seatsAvailable ?? 1, 1)}
                value={count}
                onChange={(event) => setCount(Number(event.target.value))}
                className="mt-1 w-full border px-3 py-2"
              />
            </label>
            {Array.from({ length: count }, (_, index) => (
              <div key={index} className="space-y-2">
                <input name={`name-${index}`} required placeholder={`Traveller ${index + 1} name`} className="w-full border px-3 py-2" />
                <input name={`phone-${index}`} placeholder={`Traveller ${index + 1} mobile`} className="w-full border px-3 py-2" />
              </div>
            ))}
            <button type="submit" disabled={soldOut} className="w-full bg-ocean py-3 text-white disabled:opacity-50">
              {soldOut ? "Sold out" : "Reserve with advance"}
            </button>
          </form>
          {bookingId && (
            <>
              <div className="mt-3 flex gap-2">
                <input
                  value={coupon}
                  onChange={(event) => setCoupon(event.target.value)}
                  placeholder="Coupon code"
                  className="w-full border px-3 py-2"
                />
                <button type="button" className="border px-3 py-2" onClick={() => couponMutation.mutate()}>
                  Apply
                </button>
              </div>
              <button type="button" className="mt-3 w-full bg-sand py-3 text-navy" onClick={() => payment.mutate(bookingId)}>
                Pay advance now
              </button>
            </>
          )}
          {message && <p className="mt-3 text-sm text-ocean">{message}</p>}
          <button
            type="button"
            className="mt-4 block text-sm text-ocean"
            onClick={() => {
              if (!getUser()) {
                notifyInfo("Please login to save this trip");
                navigate("/login");
                return;
              }
              addWishlist(trip.id)
                .then(() => {
                  setMessage("Saved to your wishlist.");
                  notifySuccess("Saved to your wishlist");
                })
                .catch(() => {
                  setMessage("Could not save this trip.");
                  notifyError("Could not save this trip.");
                });
            }}
          >
            Save to wishlist
          </button>
          <a href={`https://wa.me/91${settings.data?.whatsapp || settings.data?.phone || "9103369258"}?text=${encodeURIComponent(`I want to know more about ${trip.title}`)}`} className="mt-3 block text-sm text-ocean">
            Ask on WhatsApp
          </a>
          <Link to="/contact" className="mt-3 block text-sm text-ocean">
            Need help choosing a batch?
          </Link>
        </motion.aside>
      </div>

      {trip.related?.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pb-24">
          <h2 className="font-[family-name:var(--font-display)] text-3xl">Related trips</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {trip.related.map((item) => (
              <TripCardView key={item.id} trip={item} />
            ))}
          </div>
        </section>
      )}

      <div className="no-print fixed inset-x-0 bottom-14 z-30 border-t bg-white p-3 md:hidden">
        <a href="#book" className="block bg-ocean py-3 text-center text-white">
          {soldOut ? "Sold out" : `Book from ${formatInr(trip.startingPricePaise)}`}
        </a>
      </div>
    </main>
  );
}
