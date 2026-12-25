import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { PhotoCarousel } from "../components/media/PhotoCarousel";
import { PageLoader } from "../components/motion/PageLoader";
import { Reveal } from "../components/motion/Reveal";
import { TripCardView } from "../components/trips/TripCardView";
import { destinationPhotos } from "../lib/destinationPhotos";
import { getDestination, getDestinations } from "../services/api";

export function DestinationsPage() {
  const destinations = useQuery({ queryKey: ["destinations"], queryFn: getDestinations });
  if (destinations.isLoading) return <PageLoader label="Loading destinations…" />;
  return (
    <Reveal>
    <main className="site-wrap py-10">
      <h1 className="font-[family-name:var(--font-display)] text-4xl">Destinations</h1>
      {destinations.data?.length === 0 && <p className="mt-8">No destinations yet.</p>}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {destinations.data?.map((destination) => (
          <Link key={destination.id} to={`/destinations/${destination.slug}`} className="card-lift site-card overflow-hidden">
            <PhotoCarousel images={destinationPhotos(destination)} alt={destination.name} className="h-44" imgClassName="h-44 w-full object-cover" />
            <div className="p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-ocean">{destination.scope}</p>
              <h2 className="mt-2 text-xl">{destination.name}</h2>
              <p className="mt-2 text-sm text-slate-600">{destination.summary}</p>
            </div>
          </Link>
        ))}
      </div>
    </main>
    </Reveal>
  );
}

export function DestinationPage() {
  const { slug = "" } = useParams();
  const destination = useQuery({ queryKey: ["destination", slug], queryFn: () => getDestination(slug) });

  if (destination.isLoading) return <PageLoader label="Loading destination…" />;
  if (!destination.data) return <p className="site-wrap py-16">Destination not found.</p>;

  const photos = destinationPhotos(destination.data);

  return (
    <main>
      <section className="destination-hero relative h-[42vh] bg-navy">
        {photos.length ? (
          <PhotoCarousel
            images={photos}
            alt={destination.data.name}
            className="h-full"
            imgClassName="h-full w-full object-cover"
            controls={photos.length > 1}
          />
        ) : null}
        <div className="site-wrap pointer-events-none absolute inset-x-0 bottom-0 z-[2] py-8 text-white">
          <p className="text-sm uppercase tracking-[0.18em]">{destination.data.scope}</p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl">{destination.data.name}</h1>
        </div>
      </section>
      <div className="site-wrap py-10">
        <p className="max-w-3xl text-lg text-slate-600">{destination.data.description ?? destination.data.summary}</p>
        {destination.data.bestTimeToVisit && <p className="mt-3 text-sm text-ocean">Best time: {destination.data.bestTimeToVisit}</p>}
        {(!destination.data.trips || destination.data.trips.length === 0) && (
          <p className="mt-10">No trips for this destination yet.</p>
        )}
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {destination.data.trips?.map((trip) => (
            <TripCardView key={trip.id} trip={trip} />
          ))}
        </div>
      </div>
    </main>
  );
}
