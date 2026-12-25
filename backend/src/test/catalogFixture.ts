import { prisma } from "../lib/prisma.js";

export async function ensureTestCatalog() {
  await prisma.businessSetting.upsert({
    where: { key: "upiId" },
    update: { value: "testdiaries@upi" },
    create: { key: "upiId", value: "testdiaries@upi" },
  });

  for (const [name, occupancy] of [
    ["Double", 2],
    ["Triple", 3],
    ["Quad", 4],
  ] as const) {
    await prisma.roomType.upsert({ where: { name }, update: { occupancy }, create: { name, occupancy } });
  }

  const destination = await prisma.destination.upsert({
    where: { slug: "kashmir" },
    update: { isPublished: true },
    create: {
      name: "Kashmir",
      slug: "kashmir",
      scope: "DOMESTIC",
      region: "North India",
      summary: "Winter valleys",
      description: "A winter valley",
      isPublished: true,
    },
  });

  const category = await prisma.tripCategory.upsert({
    where: { slug: "backpacking" },
    update: { name: "Backpacking" },
    create: { name: "Backpacking", slug: "backpacking" },
  });

  const trip = await prisma.trip.upsert({
    where: { slug: "kashmir-winter-journey" },
    update: { status: "PUBLISHED", isFeatured: true, destinationId: destination.id },
    create: {
      destinationId: destination.id,
      title: "Kashmir Winter Journey",
      slug: "kashmir-winter-journey",
      summary: "Snow and valleys",
      description: "A winter Kashmir departure.",
      durationNights: 5,
      durationDays: 6,
      pickupLocation: "Srinagar",
      dropLocation: "Srinagar",
      startingPricePaise: 2500000,
      compareAtPricePaise: 2650000,
      advancePerPersonPaise: 100,
      badge: "Bestseller",
      status: "PUBLISHED",
      isFeatured: true,
    },
  });

  await prisma.tripCategoryMap.upsert({
    where: { tripId_categoryId: { tripId: trip.id, categoryId: category.id } },
    update: {},
    create: { tripId: trip.id, categoryId: category.id },
  });

  if ((await prisma.itineraryDay.count({ where: { tripId: trip.id } })) === 0) {
    await prisma.itineraryDay.create({
      data: { tripId: trip.id, dayNumber: 1, title: "Arrive", description: "Meet the group in Srinagar." },
    });
  }

  const rooms = await prisma.roomType.findMany();
  for (const room of rooms) {
    await prisma.tripPricing.upsert({
      where: { tripId_roomTypeId: { tripId: trip.id, roomTypeId: room.id } },
      update: {},
      create: {
        tripId: trip.id,
        roomTypeId: room.id,
        adultPricePaise: room.name === "Double" ? 2750000 : room.name === "Quad" ? 2400000 : 2500000,
      },
    });
  }

  const openBatch = await prisma.departureBatch.findFirst({
    where: { tripId: trip.id, status: { in: ["OPEN", "FILLING_FAST"] }, seatsAvailable: { gt: 0 } },
  });
  if (!openBatch) {
    await prisma.departureBatch.create({
      data: {
        tripId: trip.id,
        startDate: new Date("2026-12-26T04:00:00.000Z"),
        endDate: new Date("2026-12-31T04:00:00.000Z"),
        pickupLocation: "Srinagar",
        capacity: 18,
        seatsAvailable: 12,
        status: "OPEN",
      },
    });
  }

  await prisma.blog.upsert({
    where: { slug: "packing-for-snow" },
    update: { isPublished: true },
    create: {
      slug: "packing-for-snow",
      title: "Packing for snow",
      excerpt: "Layers",
      body: "Carry thermals.",
      isPublished: true,
      publishedAt: new Date(),
    },
  });

  return { destination, trip };
}

export async function clearTestCatalog() {
  const trip = await prisma.trip.findUnique({ where: { slug: "kashmir-winter-journey" } });
  if (trip) {
    const bookings = await prisma.booking.findMany({ where: { tripId: trip.id }, select: { id: true } });
    const bookingIds = bookings.map((booking) => booking.id);
    if (bookingIds.length) {
      await prisma.refund.deleteMany({ where: { bookingId: { in: bookingIds } } });
      await prisma.invoice.deleteMany({ where: { bookingId: { in: bookingIds } } });
      await prisma.payment.deleteMany({ where: { bookingId: { in: bookingIds } } });
      await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
    }
    await prisma.review.deleteMany({ where: { tripId: trip.id } });
    await prisma.wishlist.deleteMany({ where: { tripId: trip.id } });
    await prisma.trip.delete({ where: { id: trip.id } });
  }
  await prisma.blog.deleteMany({ where: { slug: "packing-for-snow" } });
  await prisma.destination.deleteMany({ where: { slug: "kashmir" } });
  await prisma.tripCategory.deleteMany({ where: { slug: "backpacking" } });
}
