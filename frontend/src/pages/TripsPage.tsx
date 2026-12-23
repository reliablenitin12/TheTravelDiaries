import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { PageLoader } from "../components/motion/PageLoader";
import { Reveal } from "../components/motion/Reveal";
import { TripCardView } from "../components/trips/TripCardView";
import { notifyInfo } from "../lib/notify";
import { getDestinations, getPublicSettings, getTrips } from "../services/api";

export function TripsPage() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(
    () => ({
      q: params.get("q") ?? undefined,
      category: params.get("category") ?? undefined,
      scope: params.get("scope") ?? undefined,
      destination: params.get("destination") ?? undefined,
      month: params.get("month") ?? undefined,
      sort: params.get("sort") ?? undefined,
      maxPrice: params.get("maxPrice") ?? undefined,
      duration: params.get("duration") ?? undefined,
      availability: params.get("availability") ?? undefined,
    }),
    [params],
  );
  const trips = useQuery({ queryKey: ["trips", filters], queryFn: () => getTrips(filters) });
  const destinations = useQuery({ queryKey: ["destinations"], queryFn: getDestinations });
  const settings = useQuery({ queryKey: ["settings"], queryFn: getPublicSettings });

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
    notifyInfo("Trip filters updated");
  }

  return (
    <Reveal>
    <main className="mx-auto max-w-6xl px-5 py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">{settings.data?.tripsPageTitle || "Explore trips"}</h1>
      <p className="mt-3 max-w-2xl text-slate-600">
        {settings.data?.tripsPageIntro || "Filter group departures by destination, travel style, month, and budget. Open a trip to see dates, occupancy, and the itinerary."}
      </p>
      <div className="mt-6 grid gap-3 md:grid-cols-3 lg:grid-cols-6">
        <input
          defaultValue={filters.q}
          placeholder="Search trips"
          className="border px-3 py-2"
          onBlur={(event) => update("q", event.target.value)}
        />
        <select className="border px-3 py-2" value={filters.scope ?? ""} onChange={(event) => update("scope", event.target.value)}>
          <option value="">India and international</option>
          <option value="DOMESTIC">India</option>
          <option value="INTERNATIONAL">International</option>
        </select>
        <select className="border px-3 py-2" value={filters.destination ?? ""} onChange={(event) => update("destination", event.target.value)}>
          <option value="">All destinations</option>
          {destinations.data?.map((destination) => (
            <option key={destination.id} value={destination.slug}>
              {destination.name}
            </option>
          ))}
        </select>
        <select className="border px-3 py-2" value={filters.category ?? ""} onChange={(event) => update("category", event.target.value)}>
          <option value="">All styles</option>
          <option value="backpacking">Backpacking</option>
          <option value="treks">Treks</option>
          <option value="biking">Biking</option>
          <option value="all-women">All Women</option>
          <option value="honeymoon">Honeymoon</option>
          <option value="weekend">Weekend</option>
          <option value="international">International</option>
        </select>
        <select className="border px-3 py-2" value={filters.month ?? ""} onChange={(event) => update("month", event.target.value)}>
          <option value="">Any month</option>
          <option value="12">December</option>
          <option value="1">January</option>
          <option value="2">February</option>
          <option value="3">March</option>
        </select>
        <select className="border px-3 py-2" value={filters.sort ?? ""} onChange={(event) => update("sort", event.target.value)}>
          <option value="">Featured first</option>
          <option value="price">Price</option>
        </select>
        <select className="border px-3 py-2" value={filters.maxPrice ?? ""} onChange={(event) => update("maxPrice", event.target.value)}>
          <option value="">Any budget</option>
          <option value="1000000">Under ₹10,000</option>
          <option value="2500000">Under ₹25,000</option>
          <option value="4000000">Under ₹40,000</option>
        </select>
        <select className="border px-3 py-2" value={filters.duration ?? ""} onChange={(event) => update("duration", event.target.value)}>
          <option value="">Any duration</option>
          <option value="5">5 days</option>
          <option value="6">6 days</option>
          <option value="7">7 days</option>
          <option value="8">8 days</option>
          <option value="9">9 days</option>
        </select>
        <select className="border px-3 py-2" value={filters.availability ?? ""} onChange={(event) => update("availability", event.target.value)}>
          <option value="">Any availability</option>
          <option value="true">Open seats only</option>
        </select>
      </div>
      {trips.isLoading && <PageLoader label="Loading trips…" />}
      {trips.isError && <p className="mt-8 text-red-700">Could not load trips. Try again in a moment.</p>}
      {trips.data?.length === 0 && <p className="mt-8">No trips match these filters.</p>}
      <p className="mt-6 text-sm text-slate-500">
        {trips.data?.length ?? 0} {trips.data?.length === 1 ? "trip" : "trips"}
      </p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {trips.data?.map((trip) => (
          <TripCardView key={trip.id} trip={trip} />
        ))}
      </div>
    </main>
    </Reveal>
  );
}
