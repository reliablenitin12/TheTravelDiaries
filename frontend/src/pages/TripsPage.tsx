import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { SiteField } from "../components/forms/SiteField";
import { PageLoader } from "../components/motion/PageLoader";
import { Reveal } from "../components/motion/Reveal";
import { TripCardView } from "../components/trips/TripCardView";
import { notifyInfo } from "../lib/notify";
import { formatInr } from "../lib/money";
import { getCatalogFilters, getPublicSettings, getTrips } from "../services/api";

function monthLabel(month: number) {
  return new Date(Date.UTC(2026, month - 1, 1)).toLocaleString("en-IN", { month: "long" });
}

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
  const catalog = useQuery({ queryKey: ["catalog-filters"], queryFn: getCatalogFilters });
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
    <main className="site-wrap py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">{settings.data?.tripsPageTitle || "Trips"}</h1>
      {settings.data?.tripsPageIntro && <p className="mt-3 max-w-2xl text-slate-600">{settings.data.tripsPageIntro}</p>}
      <div className="site-card mt-6 grid gap-3 p-4 md:grid-cols-3 lg:grid-cols-6">
        <SiteField label="Search">
          <input
            defaultValue={filters.q}
            placeholder="Search trips"
            className="input"
            onBlur={(event) => update("q", event.target.value)}
          />
        </SiteField>
        <SiteField label="Region">
          <select className="input" value={filters.scope ?? ""} onChange={(event) => update("scope", event.target.value)}>
            <option value="">India and international</option>
            <option value="DOMESTIC">India</option>
            <option value="INTERNATIONAL">International</option>
          </select>
        </SiteField>
        <SiteField label="Destination">
          <select className="input" value={filters.destination ?? ""} onChange={(event) => update("destination", event.target.value)}>
            <option value="">All destinations</option>
            {catalog.data?.destinations.map((destination) => (
              <option key={destination.id} value={destination.slug}>
                {destination.name}
              </option>
            ))}
          </select>
        </SiteField>
        <SiteField label="Style">
          <select className="input" value={filters.category ?? ""} onChange={(event) => update("category", event.target.value)}>
            <option value="">All styles</option>
            {catalog.data?.categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>
        </SiteField>
        <SiteField label="Month">
          <select className="input" value={filters.month ?? ""} onChange={(event) => update("month", event.target.value)}>
            <option value="">Any month</option>
            {catalog.data?.months.map((month) => (
              <option key={month} value={String(month)}>
                {monthLabel(month)}
              </option>
            ))}
          </select>
        </SiteField>
        <SiteField label="Sort">
          <select className="input" value={filters.sort ?? ""} onChange={(event) => update("sort", event.target.value)}>
            <option value="">Featured first</option>
            <option value="price">Price</option>
          </select>
        </SiteField>
        <SiteField label="Budget">
          <select className="input" value={filters.maxPrice ?? ""} onChange={(event) => update("maxPrice", event.target.value)}>
            <option value="">Any budget</option>
            {catalog.data?.maxPrices.map((price) => (
              <option key={price} value={String(price)}>
                Under {formatInr(price)}
              </option>
            ))}
          </select>
        </SiteField>
        <SiteField label="Duration">
          <select className="input" value={filters.duration ?? ""} onChange={(event) => update("duration", event.target.value)}>
            <option value="">Any duration</option>
            {catalog.data?.durations.map((days) => (
              <option key={days} value={String(days)}>
                {days} days
              </option>
            ))}
          </select>
        </SiteField>
        <SiteField label="Seats">
          <select className="input" value={filters.availability ?? ""} onChange={(event) => update("availability", event.target.value)}>
            <option value="">Any availability</option>
            <option value="true">Open seats only</option>
          </select>
        </SiteField>
      </div>
      {trips.isLoading && <PageLoader label="Loading trips…" />}
      {trips.isError && <p className="mt-8 text-red-700">Could not load trips. Try again in a moment.</p>}
      {trips.data?.length === 0 && (
        <div className="site-card mt-8 p-5">
          <p>No trips match these filters yet.</p>
          <Link to="/contact" className="btn btn-primary mt-4">
            Ask us to plan a trip
          </Link>
        </div>
      )}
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
