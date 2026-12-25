import { useMemo, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { PhotoCarousel } from "../components/media/PhotoCarousel";
import { PageLoader } from "../components/motion/PageLoader";
import { Reveal } from "../components/motion/Reveal";
import { TripCardView } from "../components/trips/TripCardView";
import { destinationPhotos } from "../lib/destinationPhotos";
import { notifyInfo } from "../lib/notify";
import { getRecentTrips } from "../lib/recent";
import { getHome, getTrips } from "../services/api";
import type { TripCard } from "../types/api";

function TripRow({ title, href, trips }: { title: string; href: string; trips: TripCard[] }) {
  if (!trips.length) return null;
  return (
    <Reveal>
    <section className="site-wrap py-14">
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
  if (home.isError || !home.data) return <p className="site-wrap py-16">Could not load trips. Check that the API is running.</p>;
  const cms = home.data.cms;
  const valueProps = [cms?.valueProp1, cms?.valueProp2, cms?.valueProp3, cms?.valueProp4].filter(Boolean);

  return (
    <main>
      <section className="relative min-h-[78vh] overflow-hidden bg-navy text-white">
        {cms?.heroImageUrl && (
          <img
            src={cms.heroImageUrl}
            alt=""
            className="hero-kenburns absolute inset-0 h-full w-full object-cover opacity-45"
          />
        )}
        <div className="site-wrap relative flex min-h-[78vh] flex-col justify-end py-16">
          {(cms?.heroEyebrow || cms?.brandName) && (
            <p className="text-sm tracking-[0.28em] uppercase text-white/70">{cms.heroEyebrow || cms.brandName}</p>
          )}
          {cms?.tagline && (
            <Reveal>
            <h1 className="mt-4 max-w-3xl font-[family-name:var(--font-display)] text-4xl leading-tight md:text-6xl">
              {cms.tagline}
            </h1>
            </Reveal>
          )}
          <form onSubmit={onSearch} className="site-search mt-8 max-w-xl">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={cms?.searchPlaceholder || "Search"}
              className="px-4 text-navy outline-none"
            />
            <button type="submit" className="btn btn-secondary">
              Search
            </button>
          </form>
          <div className="mt-6 flex flex-wrap gap-2">
            {home.data.categories.map((category) => (
              <Link
                key={category.id}
                to={category.slug === "customized" ? "/customized" : `/trips?category=${category.slug}`}
                className="chip border border-white/40 text-white"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {(home.data.banners ?? []).length > 0 && (
        <Reveal>
          <section className="bg-white py-10">
            <div className="site-wrap grid gap-4 md:grid-cols-2">
              {(home.data.banners ?? []).map((banner) => (
                <article key={banner.id} className="card-lift site-card overflow-hidden bg-navy text-white">
                  {banner.imageUrl && <img src={banner.imageUrl} alt="" className="h-44 w-full object-cover opacity-80" />}
                  <div className="p-5">
                    <h2 className="font-[family-name:var(--font-display)] text-2xl">{banner.title}</h2>
                    {banner.subtitle && <p className="mt-2 text-sm text-white/80">{banner.subtitle}</p>}
                    {banner.ctaHref && banner.ctaLabel && (
                      <Link to={banner.ctaHref} className="mt-4 inline-block text-sm text-sand">
                        {banner.ctaLabel}
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {(home.data.sections ?? []).length > 0 && (
        <Reveal>
          <section className="site-wrap py-10">
            <div className="grid gap-4 md:grid-cols-2">
              {(home.data.sections ?? []).map((section) => (
                <article key={section.id} className="site-card p-5">
                  <h2 className="font-[family-name:var(--font-display)] text-2xl">{section.title}</h2>
                  {section.body && <p className="mt-3 text-slate-600">{section.body}</p>}
                </article>
              ))}
            </div>
          </section>
        </Reveal>
      )}

      <Reveal>
      <section className="border-b bg-white">
        <div className="site-wrap grid gap-4 py-8 sm:grid-cols-4">
          <div>
            <p className="text-2xl">{home.data.stats.trips}</p>
            <p className="text-sm text-slate-500">Live trips</p>
          </div>
          <div>
            <p className="text-2xl">{home.data.stats.destinations}</p>
            <p className="text-sm text-slate-500">Destinations</p>
          </div>
          <div>
            <p className="text-2xl">{home.data.stats.reviews}</p>
            <p className="text-sm text-slate-500">Published reviews</p>
          </div>
          {(cms?.groupAgeValue || cms?.groupAgeLabel || home.data.stats.travellersLabel) && (
            <div>
              <p className="text-2xl">{cms?.groupAgeValue}</p>
              <p className="text-sm text-slate-500">{cms?.groupAgeLabel || home.data.stats.travellersLabel}</p>
            </div>
          )}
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
      <TripRow title={cms?.bestsellersTitle || "On offer"} href="/trips" trips={home.data.bestsellers} />

      <Reveal>
      <section className="bg-white py-14">
        <div className="site-wrap">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-display)] text-3xl">{cms?.upcomingTitle || "Upcoming departures"}</h2>
            <div className="flex gap-2">
              {(["ALL", "DOMESTIC", "INTERNATIONAL"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setScope(value)}
                  className={`chip ${scope === value ? "bg-ocean text-white" : "border"}`}
                >
                  {value === "ALL" ? "All" : value === "DOMESTIC" ? "India" : "International"}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-8 grid gap-4">
            {upcoming.map((item) => (
              <Link key={item.id} to={`/trips/${item.trip.slug}`} className="site-card grid gap-3 p-4 md:grid-cols-[1fr_auto] md:items-center">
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

      {home.data.categoryRows.map((row) => (
        <TripRow key={row.id} title={row.name} href={`/trips?category=${row.slug}`} trips={row.trips} />
      ))}
      <TripRow title={cms?.internationalTitle || "International"} href="/trips?scope=INTERNATIONAL" trips={home.data.international} />

      <Reveal>
      <section className="bg-white py-14">
        <div className="site-wrap">
          <div className="flex items-end justify-between">
            <h2 className="font-[family-name:var(--font-display)] text-3xl">{cms?.destinationsTitle || "Destinations"}</h2>
            <Link to="/destinations" className="text-sm text-ocean">
              View all
            </Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {home.data.destinations.map((destination) => (
              <Link key={destination.id} to={`/destinations/${destination.slug}`} className="card-lift site-card overflow-hidden">
                <PhotoCarousel images={destinationPhotos(destination)} alt={destination.name} className="h-28" imgClassName="h-28 w-full object-cover" />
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

      {(cms?.customTitle || cms?.customBody) && (
      <Reveal>
      <section className="bg-navy py-14 text-white">
        <div className="site-wrap grid gap-8 md:grid-cols-2">
          <div>
            {cms?.customTitle && <h2 className="font-[family-name:var(--font-display)] text-3xl">{cms.customTitle}</h2>}
            {cms?.customBody && <p className="mt-4 text-white/75">{cms.customBody}</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              {cms?.customCta && (
                <Link to="/customized" className="btn btn-secondary">
                  {cms.customCta}
                </Link>
              )}
              {cms?.corporateCta && (
                <Link to="/corporate" className="btn btn-on-dark">
                  {cms.corporateCta}
                </Link>
              )}
            </div>
          </div>
          {valueProps.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {valueProps.map((item) => (
                <div key={item} className="rounded-[var(--radius-card)] border border-white/15 p-4">
                  {item}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      </Reveal>
      )}

      <Reveal>
      <section className="site-wrap py-14">
        <div className="flex items-end justify-between">
          <h2 className="font-[family-name:var(--font-display)] text-3xl">{cms?.storiesTitle || "Traveller stories"}</h2>
          <Link to="/reviews" className="text-sm text-ocean">
            All reviews
          </Link>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {home.data.testimonials.map((item) => (
            <blockquote key={item.id} className="site-card p-5">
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
        <div className="site-wrap">
          <h2 className="font-[family-name:var(--font-display)] text-3xl">{cms?.blogsTitle || "Travel notes"}</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {home.data.blogs.map((blog) => (
              <Link key={blog.id} to={`/blogs/${blog.slug}`} className="site-card p-5">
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
      <section className="site-wrap py-14">
        <h2 className="font-[family-name:var(--font-display)] text-3xl">{cms?.faqTitle || "Have any doubts?"}</h2>
        <div className="mt-6 space-y-3">
          {home.data.faqs.map((faq) => (
            <details key={faq.id} className="site-card p-4">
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
