import { DepartureStatus } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { advancePerPersonPaise } from "../../lib/advance.js";
import { prisma } from "../../lib/prisma.js";
import { fail, ok } from "../../utils/apiResponse.js";

export const tripsRouter = Router();

const listQuery = z.object({
  q: z.string().optional(),
  destination: z.string().optional(),
  category: z.string().optional(),
  type: z.string().optional(),
  scope: z.enum(["DOMESTIC", "INTERNATIONAL"]).optional(),
  month: z.coerce.number().min(1).max(12).optional(),
  featured: z.enum(["true", "false"]).optional(),
  sort: z.enum(["price", "popular", "upcoming"]).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  duration: z.coerce.number().int().min(1).optional(),
  availability: z.enum(["true", "false"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(48),
});

function tripCardInclude() {
  return {
    destination: { select: { name: true, slug: true, scope: true, region: true } },
    categories: { include: { category: true } },
    types: { include: { type: true } },
    departures: {
      where: { status: { in: [DepartureStatus.OPEN, DepartureStatus.FILLING_FAST] } },
      orderBy: { startDate: "asc" as const },
      take: 1,
    },
    reviews: { where: { isPublished: true }, select: { rating: true } },
  };
}

export function serializeTripCard(trip: {
  id: string;
  title: string;
  slug: string;
  summary: string;
  durationNights: number;
  durationDays: number;
  pickupLocation: string | null;
  dropLocation: string | null;
  startingPricePaise: number;
  compareAtPricePaise: number | null;
  badge: string | null;
  heroImageUrl: string | null;
  isFeatured: boolean;
  destination: { name: string; slug: string; scope: string; region: string | null };
  categories: { category: { name: string; slug: string } }[];
  types: { type: { name: string; slug: string } }[];
  departures: { startDate: Date; seatsAvailable: number; status: string }[];
  reviews: { rating: number }[];
}) {
  const ratings = trip.reviews.map((review) => review.rating);
  return {
    id: trip.id,
    title: trip.title,
    slug: trip.slug,
    summary: trip.summary,
    durationNights: trip.durationNights,
    durationDays: trip.durationDays,
    pickupLocation: trip.pickupLocation,
    dropLocation: trip.dropLocation,
    startingPricePaise: trip.startingPricePaise,
    compareAtPricePaise: trip.compareAtPricePaise,
    badge: trip.badge,
    heroImageUrl: trip.heroImageUrl,
    isFeatured: trip.isFeatured,
    destination: trip.destination,
    categories: trip.categories.map((item) => item.category),
    types: trip.types.map((item) => item.type),
    nextDeparture: trip.departures[0] ?? null,
    rating:
      ratings.length === 0
        ? null
        : Number((ratings.reduce((sum, value) => sum + value, 0) / ratings.length).toFixed(1)),
    reviewCount: ratings.length,
  };
}

tripsRouter.get("/categories", async (_req, res, next) => {
  try {
    return ok(res, await prisma.tripCategory.findMany({ orderBy: { name: "asc" } }));
  } catch (error) {
    next(error);
  }
});

tripsRouter.get("/catalog/filters", async (_req, res, next) => {
  try {
    const [categories, destinations, published, departures] = await Promise.all([
      prisma.tripCategory.findMany({ orderBy: { name: "asc" } }),
      prisma.destination.findMany({
        where: { isPublished: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, slug: true, scope: true },
      }),
      prisma.trip.findMany({
        where: { status: "PUBLISHED" },
        select: { durationDays: true, startingPricePaise: true },
      }),
      prisma.departureBatch.findMany({
        where: { status: { in: [DepartureStatus.OPEN, DepartureStatus.FILLING_FAST] }, trip: { status: "PUBLISHED" } },
        select: { startDate: true },
      }),
    ]);

    return ok(res, {
      categories,
      destinations,
      durations: [...new Set(published.map((trip) => trip.durationDays))].sort((a, b) => a - b),
      maxPrices: [...new Set(published.map((trip) => trip.startingPricePaise))].sort((a, b) => a - b),
      months: [...new Set(departures.map((batch) => batch.startDate.getUTCMonth() + 1))].sort((a, b) => a - b),
    });
  } catch (error) {
    next(error);
  }
});

tripsRouter.get("/trips", async (req, res, next) => {
  try {
    const query = listQuery.parse(req.query);
    const trips = await prisma.trip.findMany({
      where: {
        status: "PUBLISHED",
        ...(query.q
          ? {
              OR: [
                { title: { contains: query.q, mode: "insensitive" } },
                { destination: { name: { contains: query.q, mode: "insensitive" } } },
                { pickupLocation: { contains: query.q, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(query.destination ? { destination: { slug: query.destination } } : {}),
        ...(query.scope ? { destination: { scope: query.scope } } : {}),
        ...(query.featured === "true" ? { isFeatured: true } : {}),
        ...(query.category
          ? { categories: { some: { category: { slug: query.category } } } }
          : {}),
        ...(query.type ? { types: { some: { type: { slug: query.type } } } } : {}),
        ...(query.month || query.availability === "true"
          ? {
              departures: {
                some: { status: { in: [DepartureStatus.OPEN, DepartureStatus.FILLING_FAST] } },
              },
            }
          : {}),
        ...(query.minPrice || query.maxPrice
          ? {
              startingPricePaise: {
                ...(query.minPrice ? { gte: query.minPrice } : {}),
                ...(query.maxPrice ? { lte: query.maxPrice } : {}),
              },
            }
          : {}),
        ...(query.duration ? { durationDays: query.duration } : {}),
      },
      include: tripCardInclude(),
      orderBy:
        query.sort === "price"
          ? { startingPricePaise: "asc" }
          : query.sort === "upcoming"
            ? { createdAt: "desc" }
            : { isFeatured: "desc" },
    });

    const cards = trips
      .map((trip) => serializeTripCard(trip as unknown as Parameters<typeof serializeTripCard>[0]))
      .filter((trip) =>
        query.month ? trip.nextDeparture && new Date(trip.nextDeparture.startDate).getUTCMonth() + 1 === query.month : true,
      );
    const start = (query.page - 1) * query.pageSize;
    return ok(res, cards.slice(start, start + query.pageSize), {
      total: cards.length,
      page: query.page,
      pageSize: query.pageSize,
    });
  } catch (error) {
    next(error);
  }
});

tripsRouter.get("/trips/:slug/departures", async (req, res, next) => {
  try {
    const trip = await prisma.trip.findFirst({
      where: { slug: String(req.params.slug), status: "PUBLISHED" },
      select: { id: true },
    });
    if (!trip) return fail(res, 404, "TRIP_NOT_FOUND", "Trip not found");
    const departures = await prisma.departureBatch.findMany({
      where: { tripId: trip.id, status: { in: [DepartureStatus.OPEN, DepartureStatus.FILLING_FAST, DepartureStatus.SOLD_OUT] } },
      orderBy: { startDate: "asc" },
    });
    return ok(res, departures);
  } catch (error) {
    next(error);
  }
});

tripsRouter.get("/trips/:slug", async (req, res, next) => {
  try {
    const trip = await prisma.trip.findFirst({
      where: { slug: String(req.params.slug), status: "PUBLISHED" },
      include: {
        destination: true,
        categories: { include: { category: true } },
        types: { include: { type: true } },
        images: { orderBy: { sortOrder: "asc" } },
        itinerary: { orderBy: { dayNumber: "asc" }, include: { activities: true } },
        inclusions: true,
        exclusions: true,
        faqs: true,
        pricing: { include: { roomType: true } },
        departures: {
          where: { status: { in: [DepartureStatus.OPEN, DepartureStatus.FILLING_FAST, DepartureStatus.SOLD_OUT] } },
          orderBy: { startDate: "asc" },
        },
        reviews: {
          where: { isPublished: true },
          include: { user: { select: { fullName: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!trip) {
      return fail(res, 404, "TRIP_NOT_FOUND", "Trip not found");
    }

    const related = await prisma.trip.findMany({
      where: {
        status: "PUBLISHED",
        slug: { not: trip.slug },
        OR: [{ destinationId: trip.destinationId }, { categories: { some: { categoryId: { in: trip.categories.map((item) => item.categoryId) } } } }],
      },
      include: tripCardInclude(),
      take: 3,
    });

    const ratings = trip.reviews.map((review) => review.rating);
    return ok(res, {
      ...trip,
      advancePerPersonPaise: advancePerPersonPaise(),
      categories: trip.categories.map((item) => item.category),
      types: trip.types.map((item) => item.type),
      highlights: Array.isArray(trip.highlights) ? trip.highlights : [],
      rating:
        ratings.length === 0
          ? null
          : Number((ratings.reduce((sum, value) => sum + value, 0) / ratings.length).toFixed(1)),
      reviewCount: ratings.length,
      related: related.map((item) => serializeTripCard(item as unknown as Parameters<typeof serializeTripCard>[0])),
    });
  } catch (error) {
    next(error);
  }
});
