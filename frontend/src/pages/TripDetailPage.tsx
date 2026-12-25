import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { SiteField } from "../components/forms/SiteField";
import { PageLoader } from "../components/motion/PageLoader";
import { Reveal } from "../components/motion/Reveal";
import { TripCardView } from "../components/trips/TripCardView";
import { getUser } from "../lib/auth";
import { notifyError, notifyInfo, notifySuccess } from "../lib/notify";
import { formatDate, formatInr } from "../lib/money";
import { rememberTrip } from "../lib/recent";
import { addWishlist, createBooking, getPublicSettings, getTrip, quoteBooking } from "../services/api";
import { getApiErrorMessage } from "../lib/apiError";

export function TripDetailPage() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const tripQuery = useQuery({ queryKey: ["trip", slug], queryFn: () => getTrip(slug) });
  const settings = useQuery({ queryKey: ["settings"], queryFn: getPublicSettings });
  const trip = tripQuery.data;
  const [batchId, setBatchId] = useState("");
  const [occupancyChoice, setOccupancyChoice] = useState("");
  const [count, setCount] = useState(1);
  const occupancyNames = trip?.pricing.map((item) => item.roomType.name) ?? [];
  const occupancy = occupancyNames.includes(occupancyChoice) ? occupancyChoice : (occupancyNames[0] ?? "Standard");
  const [message, setMessage] = useState("");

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
    enabled: Boolean(trip && selectedBatch && !soldOut && occupancy && count >= 1),
  });

  useEffect(() => {
    if (trip?.slug) rememberTrip(trip.slug);
  }, [trip?.slug]);

  const booking = useMutation({
    mutationFn: createBooking,
    onSuccess: (data) => {
      notifySuccess(`Seat held for ${data.bookingNumber}. Pay ₹1 to confirm.`);
      navigate(`/booking/${data.id}`);
    },
    onError: (error) => {
      const text = getApiErrorMessage(error, "Could not create booking. Check seats, log in, and try again.");
      setMessage(text);
      notifyError(text);
    },
  });

  function onBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!getUser()) {
      notifyInfo("Please login to reserve this trip");
      navigate(`/login?next=${encodeURIComponent(`/trips/${slug}`)}`);
      return;
    }
    if (!trip || !selectedBatch || soldOut) {
      setMessage("This departure has no seats left.");
      notifyError("This departure has no seats left.");
      return;
    }
    if (count < 1 || count > selectedBatch.seatsAvailable) {
      setMessage(`Choose between 1 and ${selectedBatch.seatsAvailable} travellers.`);
      notifyError("Traveller count is more than the seats left.");
      return;
    }
    const form = new FormData(event.currentTarget);
    const travellers = Array.from({ length: count }, (_, index) => ({
      fullName: String(form.get(`name-${index}`) || "").trim(),
      phone: String(form.get(`phone-${index}`) || "").trim(),
    }));
    if (travellers.some((traveller) => traveller.fullName.length < 2)) {
      setMessage("Enter each traveller name. Example: Asha Rao");
      notifyError("Enter each traveller name.");
      return;
    }
    if (travellers.some((traveller) => traveller.phone && !/^[6-9]\d{9}$/.test(traveller.phone))) {
      setMessage("Enter a 10-digit Indian mobile number, or leave mobile blank.");
      notifyError("Enter a valid traveller mobile number.");
      return;
    }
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
  if (tripQuery.isError || !trip) return <p className="site-wrap py-16">Trip not found.</p>;

  const gallery = trip.images.length ? trip.images : trip.heroImageUrl ? [{ id: "hero", url: trip.heroImageUrl, alt: trip.title }] : [];

  return (
    <main>
      <section className="relative h-[48vh] overflow-hidden bg-navy">
        {trip.heroImageUrl && (
          <img src={trip.heroImageUrl} alt={trip.title} className="hero-kenburns h-full w-full object-cover opacity-70" />
        )}
        <div className="site-wrap absolute inset-x-0 bottom-0 py-8 text-white">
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
        <div className="site-wrap grid grid-cols-3 gap-2 pt-4">
          {gallery.slice(0, 3).map((image) => (
            <img key={image.id} src={image.url} alt={image.alt ?? trip.title} className="h-28 w-full object-cover md:h-40" />
          ))}
        </div>
      )}

      <div className="site-wrap grid gap-8 py-10 lg:grid-cols-[1.4fr_0.8fr]">
        <Reveal>
        <div>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="site-card p-3 text-sm">
              Pickup / drop
              <br />
              <strong>
                {trip.pickupLocation} → {trip.dropLocation}
              </strong>
            </div>
            <div className="site-card p-3 text-sm">
              Duration
              <br />
              <strong>
                {trip.durationNights}N/{trip.durationDays}D
              </strong>
            </div>
            <div className="site-card p-3 text-sm">
              Age
              <br />
              <strong>
                {trip.minAge}-{trip.maxAge}
              </strong>
            </div>
            <div className="site-card p-3 text-sm">
              Group
              <br />
              <strong>Up to {trip.maxGroupSize}</strong>
            </div>
          </div>
          <div className="no-print mt-6 flex flex-wrap gap-3 text-sm">
            <button type="button" className="btn btn-ghost" onClick={onShare}>
              Share trip
            </button>
            <button
              type="button"
              className="btn btn-ghost"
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
              <details key={day.id} className="site-card p-4" open={day.dayNumber === 1}>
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
              <details key={faq.id} className="site-card p-4">
                <summary className="cursor-pointer font-medium">{faq.question}</summary>
                <p className="mt-2 text-sm text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>

          <h2 className="mt-10 text-2xl">Reviews</h2>
          <div className="mt-4 space-y-3">
            {trip.reviews.length === 0 && <p className="text-sm text-slate-500">No published reviews yet.</p>}
            {trip.reviews.map((review) => (
              <article key={review.id} className="site-card p-4">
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
          className="no-print site-card h-fit p-5 lg:sticky lg:top-24"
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
          <p className="mt-1 text-sm">
            Book a seat for {formatInr(quote.data ? Math.round(quote.data.advancePaise / Math.max(quote.data.travellerCount, 1)) : trip.advancePerPersonPaise || 100)} per person
          </p>
          {quote.data && (
            <p className="mt-2 text-sm text-slate-600">
              Total {formatInr(quote.data.subtotalPaise)} · Pay now {formatInr(quote.data.advancePaise)} · Remaining {formatInr(quote.data.remainingPaise)}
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
                className={`w-full rounded-[var(--radius-control)] border p-3 text-left text-sm ${selectedBatch?.id === batch.id ? "border-ocean bg-mist" : "border-[#d5e0ee]"}`}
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
            <SiteField label="Occupancy" required>
              <select
                className="input"
                value={occupancy}
                onChange={(event) => setOccupancyChoice(event.target.value)}
              >
                {(trip.pricing.length ? trip.pricing : [{ roomType: { name: "Standard" } }]).map((item) => (
                  <option key={item.roomType.name}>{item.roomType.name}</option>
                ))}
              </select>
            </SiteField>
            {!trip.pricing.length && <p className="text-sm text-slate-500">Using the trip starting price until occupancy prices are added.</p>}
            <SiteField label="Travellers" required>
              <input
                type="number"
                min={1}
                max={Math.max(selectedBatch?.seatsAvailable ?? 1, 1)}
                value={count}
                onChange={(event) => setCount(Math.max(1, Number(event.target.value) || 1))}
                className="input"
              />
            </SiteField>
            {Array.from({ length: count }, (_, index) => (
              <div key={index} className="space-y-2">
                <SiteField label={`Traveller ${index + 1} name`} required>
                  <input name={`name-${index}`} required minLength={2} placeholder={`Traveller ${index + 1} name, example Asha Rao`} className="input" />
                </SiteField>
                <SiteField label={`Traveller ${index + 1} mobile`} hint="Optional">
                  <input name={`phone-${index}`} inputMode="numeric" placeholder={`Traveller ${index + 1} mobile, example 9876543210`} className="input" />
                </SiteField>
              </div>
            ))}
            <button type="submit" disabled={soldOut || booking.isPending} className="btn btn-primary btn-block">
              {soldOut ? "Sold out" : booking.isPending ? "Holding seat…" : `Book seat for ${formatInr(quote.data?.advancePaise || count * 100)}`}
            </button>
          </form>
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
          {(settings.data?.whatsapp || settings.data?.phone) && (
            <a
              href={`https://wa.me/91${settings.data.whatsapp || settings.data.phone}?text=${encodeURIComponent(`I want to know more about ${trip.title}`)}`}
              className="mt-3 block text-sm text-ocean"
            >
              Ask on WhatsApp
            </a>
          )}
          <Link to="/contact" className="mt-3 block text-sm text-ocean">
            Need help choosing a batch?
          </Link>
        </motion.aside>
      </div>

      {trip.related?.length > 0 && (
        <section className="site-wrap pb-24">
          <h2 className="font-[family-name:var(--font-display)] text-3xl">Related trips</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {trip.related.map((item) => (
              <TripCardView key={item.id} trip={item} />
            ))}
          </div>
        </section>
      )}

      <div className="no-print fixed inset-x-0 bottom-14 z-30 border-t bg-white p-3 md:hidden">
        <a href="#book" className="btn btn-primary btn-block">
          {soldOut ? "Sold out" : `Book from ${formatInr(trip.startingPricePaise)}`}
        </a>
      </div>
    </main>
  );
}
