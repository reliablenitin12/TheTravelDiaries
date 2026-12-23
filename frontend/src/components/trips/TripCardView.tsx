import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { formatInr } from "../../lib/money";
import type { TripCard } from "../../types/api";

export function TripCardView({ trip }: { trip: TripCard }) {
  const save =
    trip.compareAtPricePaise && trip.compareAtPricePaise > trip.startingPricePaise
      ? trip.compareAtPricePaise - trip.startingPricePaise
      : 0;

  const reduce = useReducedMotion();

  return (
    <motion.div whileHover={reduce ? undefined : { y: -6 }} transition={{ duration: 0.25 }}>
    <Link to={`/trips/${trip.slug}`} className="group block overflow-hidden bg-white shadow-sm transition hover:shadow-lg">
      <div className="relative h-52 overflow-hidden bg-mist">
        {trip.heroImageUrl && (
          <img
            src={trip.heroImageUrl}
            alt={trip.title}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
        )}
        {trip.badge && (
          <span className="absolute left-3 top-3 bg-sand px-2 py-1 text-xs font-medium text-navy">{trip.badge}</span>
        )}
        {save > 0 && (
          <span className="absolute right-3 top-3 bg-navy/80 px-2 py-1 text-xs text-white">Save {formatInr(save)}</span>
        )}
      </div>
      <div className="border border-t-0 border-slate-200 p-4">
        <p className="text-xs tracking-[0.16em] text-ocean uppercase">{trip.destination.name}</p>
        <h3 className="mt-2 text-lg leading-snug">{trip.title}</h3>
        <p className="mt-2 text-sm text-slate-500">
          {trip.pickupLocation} to {trip.dropLocation ?? trip.pickupLocation} · {trip.durationNights}N/{trip.durationDays}D
        </p>
        {trip.rating && (
          <p className="mt-2 text-sm text-slate-600">
            {trip.rating} · {trip.reviewCount} {trip.reviewCount === 1 ? "review" : "reviews"}
          </p>
        )}
        <div className="mt-4 flex items-end justify-between">
          <div>
            {trip.compareAtPricePaise && (
              <p className="text-xs text-slate-400 line-through">{formatInr(trip.compareAtPricePaise)}</p>
            )}
            <p className="text-lg font-medium">{formatInr(trip.startingPricePaise)}</p>
          </div>
          <span className="text-sm text-ocean">View trip</span>
        </div>
      </div>
    </Link>
    </motion.div>
  );
}
