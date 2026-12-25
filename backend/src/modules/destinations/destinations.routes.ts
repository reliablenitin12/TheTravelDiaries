import { Router } from "express";
import { prisma } from "../../lib/prisma.js";
import { fail, ok } from "../../utils/apiResponse.js";
import { serializeTripCard } from "../trips/trips.routes.js";

export const destinationsRouter = Router();

destinationsRouter.get("/destinations", async (_req, res, next) => {
  try {
    const destinations = await prisma.destination.findMany({
      where: { isPublished: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        scope: true,
        region: true,
        summary: true,
        heroImageUrl: true,
        bestTimeToVisit: true,
        images: { orderBy: { sortOrder: "asc" } },
      },
    });
    return ok(res, destinations, { total: destinations.length });
  } catch (error) {
    next(error);
  }
});

destinationsRouter.get("/destinations/:slug", async (req, res, next) => {
  try {
    const destination = await prisma.destination.findFirst({
      where: { slug: String(req.params.slug), isPublished: true },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        trips: {
          where: { status: "PUBLISHED" },
          include: {
            destination: { select: { name: true, slug: true, scope: true, region: true } },
            categories: { include: { category: true } },
            types: { include: { type: true } },
            departures: {
              where: { status: { in: ["OPEN", "FILLING_FAST"] } },
              orderBy: { startDate: "asc" },
              take: 1,
            },
            reviews: { where: { isPublished: true }, select: { rating: true } },
          },
        },
        blogs: { where: { isPublished: true }, take: 3 },
      },
    });
    if (!destination) {
      return fail(res, 404, "DESTINATION_NOT_FOUND", "Destination not found");
    }
    return ok(res, {
      ...destination,
      trips: destination.trips.map((trip) => serializeTripCard(trip as unknown as Parameters<typeof serializeTripCard>[0])),
    });
  } catch (error) {
    next(error);
  }
});
