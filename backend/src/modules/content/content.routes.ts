import { Router } from "express";
import { z } from "zod";
import { loadCmsSettings, publicSettingsFrom } from "../../lib/cms.js";
import { notifyAdmins } from "../../lib/notifyAdmins.js";
import { prisma } from "../../lib/prisma.js";
import { fail, ok } from "../../utils/apiResponse.js";
import { serializeTripCard } from "../trips/trips.routes.js";

export const contentRouter = Router();

const cardInclude = {
  destination: { select: { name: true, slug: true, scope: true, region: true } },
  categories: { include: { category: true } },
  types: { include: { type: true } },
  departures: {
    where: { status: { in: ["OPEN", "FILLING_FAST"] as ("OPEN" | "FILLING_FAST")[] } },
    orderBy: { startDate: "asc" as const },
    take: 1,
  },
  reviews: { where: { isPublished: true }, select: { rating: true } },
};

async function cards(where: object, take = 8) {
  const trips = await prisma.trip.findMany({
    where: { status: "PUBLISHED", ...where },
    include: cardInclude,
    take,
    orderBy: { isFeatured: "desc" },
  });
  return trips.map((trip) => serializeTripCard(trip as unknown as Parameters<typeof serializeTripCard>[0]));
}

contentRouter.get("/home", async (_req, res, next) => {
  try {
    const [featured, discounted, international, upcoming, categories, testimonials, faqs, blogs, destinations, reviewCount, tripCount, settings, banners, sections] =
      await Promise.all([
        cards({ isFeatured: true }, 8),
        prisma.trip.findMany({
          where: { status: "PUBLISHED", compareAtPricePaise: { not: null } },
          include: cardInclude,
          orderBy: { isFeatured: "desc" },
          take: 24,
        }),
        cards({ destination: { scope: "INTERNATIONAL" } }, 6),
        prisma.departureBatch.findMany({
          where: { status: { in: ["OPEN", "FILLING_FAST"] }, trip: { status: "PUBLISHED" } },
          include: {
            trip: {
              select: {
                title: true,
                slug: true,
                durationNights: true,
                durationDays: true,
                startingPricePaise: true,
                compareAtPricePaise: true,
                pickupLocation: true,
                heroImageUrl: true,
                badge: true,
                destination: { select: { name: true, slug: true, scope: true } },
              },
            },
          },
          orderBy: { startDate: "asc" },
          take: 12,
        }),
        prisma.tripCategory.findMany({ orderBy: { name: "asc" } }),
        prisma.testimonial.findMany({ where: { isPublished: true }, orderBy: { sortOrder: "asc" } }),
        prisma.faq.findMany({ where: { isPublished: true }, orderBy: { sortOrder: "asc" } }),
        prisma.blog.findMany({ where: { isPublished: true }, orderBy: { publishedAt: "desc" }, take: 4 }),
        prisma.destination.findMany({
          where: { isPublished: true },
          orderBy: { name: "asc" },
          include: { images: { orderBy: { sortOrder: "asc" } } },
        }),
        prisma.review.count({ where: { isPublished: true } }),
        prisma.trip.count({ where: { status: "PUBLISHED" } }),
        loadCmsSettings(),
        prisma.homepageBanner.findMany({ where: { isEnabled: true }, orderBy: { sortOrder: "asc" } }),
        prisma.homepageSection.findMany({ where: { isEnabled: true }, orderBy: { sortOrder: "asc" } }),
      ]);

    const cms = publicSettingsFrom(settings);
    const bestsellers = discounted
      .filter((trip) => (trip.compareAtPricePaise ?? 0) > trip.startingPricePaise)
      .slice(0, 6)
      .map((trip) => serializeTripCard(trip as unknown as Parameters<typeof serializeTripCard>[0]));
    const categoryRows = (
      await Promise.all(
        categories.map(async (category) => ({
          id: category.id,
          name: category.name,
          slug: category.slug,
          trips: await cards({ categories: { some: { categoryId: category.id } } }, 6),
        })),
      )
    ).filter((row) => row.trips.length > 0);

    return ok(res, {
      featured,
      bestsellers,
      categoryRows,
      international,
      upcoming,
      categories,
      testimonials,
      faqs,
      blogs,
      destinations,
      cms,
      banners,
      sections: sections.map((section) => ({
        id: section.id,
        key: section.key,
        title: section.title,
        body: typeof section.payload === "object" && section.payload && "body" in section.payload ? String((section.payload as { body?: unknown }).body ?? "") : "",
      })),
      stats: {
        reviews: reviewCount,
        trips: tripCount,
        destinations: destinations.length,
        travellersLabel: cms.groupAgeLabel,
      },
    });
  } catch (error) {
    next(error);
  }
});

contentRouter.get("/faqs", async (_req, res, next) => {
  try {
    return ok(res, await prisma.faq.findMany({ where: { isPublished: true }, orderBy: { sortOrder: "asc" } }));
  } catch (error) {
    next(error);
  }
});

contentRouter.get("/reviews", async (_req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { isPublished: true },
      include: {
        user: { select: { fullName: true } },
        trip: { select: { title: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return ok(res, reviews);
  } catch (error) {
    next(error);
  }
});

contentRouter.get("/blogs", async (_req, res, next) => {
  try {
    return ok(
      res,
      await prisma.blog.findMany({
        where: { isPublished: true },
        orderBy: { publishedAt: "desc" },
      }),
    );
  } catch (error) {
    next(error);
  }
});

contentRouter.get("/blogs/:slug", async (req, res, next) => {
  try {
    const blog = await prisma.blog.findFirst({ where: { slug: String(req.params.slug), isPublished: true } });
    if (!blog) return fail(res, 404, "BLOG_NOT_FOUND", "Story not found");
    return ok(res, blog);
  } catch (error) {
    next(error);
  }
});

contentRouter.get("/pages/:key", async (req, res, next) => {
  try {
    const page = await prisma.websiteContent.findUnique({ where: { key: String(req.params.key) } });
    if (!page) return fail(res, 404, "PAGE_NOT_FOUND", "Page not found");
    return ok(res, page);
  } catch (error) {
    next(error);
  }
});

const enquirySchema = z.object({
  type: z.enum(["CONTACT", "CUSTOM", "CORPORATE"]),
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10),
  destination: z.string().optional(),
  message: z.string().optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

contentRouter.post("/enquiries", async (req, res, next) => {
  try {
    const body = enquirySchema.parse(req.body);
    const enquiry = await prisma.enquiry.create({
      data: {
        ...body,
        payload: body.payload as object | undefined,
      },
    });
    await notifyAdmins("New query received", `${enquiry.name} sent a ${enquiry.type.toLowerCase()} enquiry.`);
    return ok(res, { id: enquiry.id, status: enquiry.status }, undefined, 201);
  } catch (error) {
    next(error);
  }
});

contentRouter.post("/newsletter", async (req, res, next) => {
  try {
    const { email } = z.object({ email: z.string().email() }).parse(req.body);
    const subscriber = await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: { isActive: true },
      create: { email },
    });
    return ok(res, { id: subscriber.id }, undefined, 201);
  } catch (error) {
    next(error);
  }
});
