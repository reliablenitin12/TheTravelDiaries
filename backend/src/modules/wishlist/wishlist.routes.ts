import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { requireAuth } from "../../middleware/auth.js";
import { ok } from "../../utils/apiResponse.js";
import { serializeTripCard } from "../trips/trips.routes.js";

export const wishlistRouter = Router();

wishlistRouter.get("/me/wishlist", requireAuth, async (req, res, next) => {
  try {
    const rows = await prisma.wishlist.findMany({
      where: { userId: req.user!.id },
      include: {
        trip: {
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
      },
    });
    return ok(
      res,
      rows.map((row) => serializeTripCard(row.trip as unknown as Parameters<typeof serializeTripCard>[0])),
    );
  } catch (error) {
    next(error);
  }
});

wishlistRouter.post("/me/wishlist", requireAuth, async (req, res, next) => {
  try {
    const { tripId } = z.object({ tripId: z.string().uuid() }).parse(req.body);
    await prisma.wishlist.upsert({
      where: { userId_tripId: { userId: req.user!.id, tripId } },
      update: {},
      create: { userId: req.user!.id, tripId },
    });
    return ok(res, { tripId }, undefined, 201);
  } catch (error) {
    next(error);
  }
});

wishlistRouter.delete("/me/wishlist/:tripId", requireAuth, async (req, res, next) => {
  try {
    const tripId = String(req.params.tripId);
    await prisma.wishlist.deleteMany({ where: { userId: req.user!.id, tripId } });
    return ok(res, { tripId });
  } catch (error) {
    next(error);
  }
});
