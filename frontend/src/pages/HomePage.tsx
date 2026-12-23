import { useMemo, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { PageLoader } from "../components/motion/PageLoader";
import { Reveal } from "../components/motion/Reveal";
import { TripCardView } from "../components/trips/TripCardView";
import { notifyInfo } from "../lib/notify";
import { getRecentTrips } from "../lib/recent";
import { getHome, getTrips } from "../services/api";
import type { TripCard } from "../types/api";

function TripRow({ title, href, trips }: { title: string; href: string; trips: TripCard[] }) {
  if (!trips.length) return null;
  return (
    <Reveal>
    <section className="mx-auto max-w-6xl px-5 py-14">
      <div className="flex items-end justify-between">
        <h2 className="font-[family-name:var(--font-display)] text-3xl">{title}</h2>
        <Link to={href} className="text-sm text-ocean">
          View all
        </Link>
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {trips.map((trip) => (
          <TripCardView key={trip.id} trip={trip} />
        ))}
      </div>
    </section>
    </Reveal>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const home = useQuery({ queryKey: ["home"], queryFn: getHome });
  const recentSlugs = getRecentTrips();
  const recent = useQuery({
    queryKey: ["recent-trips", recentSlugs],
    queryFn: () => getTrips({}),
    enabled: recentSlugs.length > 0,
  });
  const [scope, setScope] = useState<"ALL" | "DOMESTIC" | "INTERNATIONAL">("ALL");
  const [query, setQuery] = useState("");

  const upcoming = useMemo(() => {
    const rows = home.data?.upcoming ?? [];
    return rows.filter((item) => scope === "ALL" || item.trip.destination.scope === scope);
  }, [home.data, scope]);

  function onSearch(event: FormEvent) {
    event.preventDefault();
    navigate(`/trips?q=${encodeURIComponent(query)}`);
    notifyInfo(query.trim() ? `Showing trips for ${query.trim()}` : "Showing all trips");
  }

  if (home.isLoading) return <PageLoader label="Loading journeys…" />;
  if (home.isError || !home.data) return <p className="px-5 py-16">Could not load trips. Check that the API is running.</p>;
  const cms = home.data.cms;

  return (
    <main>
      <section className="relative min-h-[78vh] overflow-hidden bg-navy text-white">
        <img
          src={cms?.heroImageUrl || "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1800&q=80"}
          alt=""
          className="hero-kenburns absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="relative mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-end px-5 py-16">
          <p className="text-sm tracking-[0.28em] uppercase text-white/70">{cms?.heroEyebrow || cms?.brandName || "The Travel Diaries"}</p>
          <Reveal>
          <h1 className="mt-4 max-w-3xl font-[family-name:var(--font-display)] text-4xl leading-tight md:text-6xl">
            {cms?.tagline || "Every Journey Has a Story. Let's Create Yours."}
          </h1>
          </Reveal>
          <form onSubmit={onSearch} className="mt-8 flex max-w-xl bg-white">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={cms?.searchPlaceholder || "Where do you want to go?"}
              className="w-full px-4 py-3 text-navy outline-none"
            />
            <button type="submit" className="bg-sand px-5 font-medium text-navy">
              Search
            </button>
          </form>
          <div className="mt-6 flex flex-wrap gap-2">
            {home.data.categories.map((category) => (
              <Link
                key={category.id}
                to={category.slug === "customized" ? "/customized" : `/trips?category=${category.slug}`}
                className="border border-white/40 px-3 py-1 text-sm"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Reveal>
      <section className="border-b bg-white">
        <div className="mx-auto grid max-w-6xl gap-4 px-5 py-8 sm:grid-cols-4">
          <div>
            <p className="text-2xl">{home.data.stats.trips}+</p>
            <p className="text-sm text-slate-500">Live trips</p>
          </div>
          <div>
            <p className="text-2xl">{home.data.stats.destinations}</p>
            <p className="text-sm text-slate-500">Destinations</p>
          </div>
          <div>
            <p className="text-2xl">{home.data.stats.reviews}+</p>
            <p className="text-sm text-slate-500">Published reviews</p>
          </div>
          <div>
            <p className="text-2xl">{cms?.groupAgeValue || "18-40"}</p>
            <p className="text-sm text-slate-500">{cms?.groupAgeLabel || home.data.stats.travellersLabel || "Typical group age"}</p>
          </div>
        </div>
      </section>
      </Reveal>

      {recent.data && recentSlugs.length > 0 && (
        <TripRow
          title="Recently viewed"
          href="/trips"
          trips={recent.data.filter((trip) => recentSlugs.includes(trip.slug))}
        />
      )}

      <TripRow title={cms?.featuredTitle || "Featured trips"} href="/trips" trips={home.data.featured} />
      <TripRow title={cms?.bestsellersTitle || "Best sellers"} href="/trips" trips={home.data.bestsellers} />

      <Reveal>
      <section className="bg-white py-14">
        <div className="mx-auto max-w-6xl px-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-display)] text-3xl">{cms?.upcomingTitle || "Upcoming departures"}</h2>
            <div className="flex gap-2">
              {(["ALL", "DOMESTIC", "INTERNATIONAL"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setScope(value)}
                  className={`px-3 py-1 text-sm ${scope === value ? "bg-ocean text-white" : "border"}`}
                >
                  {value === "ALL" ? "All" : value === "DOMESTIC" ? "India" : "International"}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-8 grid gap-4">
            {upcoming.map((item) => (
              <Link key={item.id} to={`/trips/${item.trip.slug}`} className="grid gap-3 border p-4 md:grid-cols-[1fr_auto] md:items-center">
                <div>
                  <p className="text-xs uppercase tracking-[0.16em] text-ocean">{item.trip.destination.name}</p>
                  <h3 className="mt-1 text-xl">{item.trip.title}</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {new Date(item.startDate).toLocaleDateString("en-IN")} · {item.trip.pickupLocation} · {item.seatsAvailable} seats left
                  </p>
                </div>
                <span className="text-ocean">Book departure</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      </Reveal>

      <TripRow title={cms?.backpackingTitle || "Backpacking"} href="/trips?category=backpacking" trips={home.data.backpacking} />
      <TripRow title={cms?.treksTitle || "Himalayan treks"} href="/trips?category=treks" trips={home.data.treks} />
      <TripRow title={cms?.internationalTitle || "International"} href="/trips?scope=INTERNATIONAL" trips={home.data.international} />

      <Reveal>
      <section className="bg-white py-14">
        <div className="mx-auto max-w-6xl px-5">
          <div className="flex items-end justify-between">
            <h2 className="font-[family-name:var(--font-display)] text-3xl">{cms?.destinationsTitle || "Destinations"}</h2>
            <Link to="/destinations" className="text-sm text-ocean">
              View all
            </Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {home.data.destinations.map((destination) => (
              <Link key={destination.id} to={`/destinations/${destination.slug}`} className="card-lift overflow-hidden border bg-white">
                {destination.heroImageUrl && (
                  <img src={destination.heroImageUrl} alt={destination.name} className="h-28 w-full object-cover" />
                )}
                <div className="p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-ocean">{destination.scope}</p>
                  <h3 className="mt-2">{destination.name}</h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      </Reveal>

      <Reveal>
      <section className="bg-navy py-14 text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 md:grid-cols-2">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-3xl">{cms?.customTitle || "Customized and corporate trips"}</h2>
            <p className="mt-4 text-white/75">
              {cms?.customBody || "Private groups, colleges, and companies can ask for a planned itinerary around dates, budget, and pace."}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/customized" className="inline-block bg-sand px-5 py-3 text-navy">
                {cms?.customCta || "Request a custom trip"}
              </Link>
              <Link to="/corporate" className="inline-block border border-white/40 px-5 py-3">
                {cms?.corporateCta || "Corporate enquiry"}
              </Link>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[cms?.valueProp1 || "Trip captains", cms?.valueProp2 || "Safe group travel", cms?.valueProp3 || "Clear pricing", cms?.valueProp4 || "Support on call"].map((item) => (
              <div key={item} className="border border-white/15 p-4">
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>
      </Reveal>

      <Reveal>
      <section className="mx-auto max-w-6xl px-5 py-14">
        <div className="flex items-end justify-between">
          <h2 className="font-[family-name:var(--font-display)] text-3xl">{cms?.storiesTitle || "Traveller stories"}</h2>
          <Link to="/reviews" className="text-sm text-ocean">
            All reviews
          </Link>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {home.data.testimonials.map((item) => (
            <blockquote key={item.id} className="border bg-white p-5">
              <p>{item.quote}</p>
              <footer className="mt-4 text-sm text-slate-500">
                {item.authorName} · {item.tripName}
              </footer>
            </blockquote>
          ))}
        </div>
      </section>
      </Reveal>

      <Reveal>
      <section className="bg-white py-14">
        <div className="mx-auto max-w-6xl px-5">
          <h2 className="font-[family-name:var(--font-display)] text-3xl">{cms?.blogsTitle || "Travel notes"}</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {home.data.blogs.map((blog) => (
              <Link key={blog.id} to={`/blogs/${blog.slug}`} className="border p-5">
                {blog.coverImageUrl ? <img src={blog.coverImageUrl} alt="" className="mb-3 h-32 w-full object-cover" /> : null}
                <h3 className="text-lg">{blog.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{blog.excerpt}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
      </Reveal>

      <Reveal>
      <section className="mx-auto max-w-6xl px-5 py-14">
        <h2 className="font-[family-name:var(--font-display)] text-3xl">{cms?.faqTitle || "Have any doubts?"}</h2>
        <div className="mt-6 space-y-3">
          {home.data.faqs.map((faq) => (
            <details key={faq.id} className="border bg-white p-4">
              <summary className="cursor-pointer font-medium">{faq.question}</summary>
              <p className="mt-2 text-sm text-slate-600">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
      </Reveal>
    </main>
  );
}
