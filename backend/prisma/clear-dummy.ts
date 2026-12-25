import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const ownerEmail = "workwiththetraveldiaries@gmail.com";
const testCoupons = ["TTD500", "OLD500", "SOON500", "OFF10", "USED1", "DEAD500", "FAIL500", "TTDNEW"];

async function main() {
  const extras = await prisma.user.findMany({
    where: { email: { endsWith: "@example.com" } },
    select: { id: true },
  });
  const extraIds = extras.map((user) => user.id);
  if (extraIds.length) {
    const bookings = await prisma.booking.findMany({ where: { userId: { in: extraIds } }, select: { id: true } });
    const bookingIds = bookings.map((booking) => booking.id);
    if (bookingIds.length) {
      await prisma.refund.deleteMany({ where: { bookingId: { in: bookingIds } } });
      await prisma.invoice.deleteMany({ where: { bookingId: { in: bookingIds } } });
      await prisma.payment.deleteMany({ where: { bookingId: { in: bookingIds } } });
      await prisma.bookingStatusHistory.deleteMany({ where: { bookingId: { in: bookingIds } } });
      await prisma.bookingTraveller.deleteMany({ where: { bookingId: { in: bookingIds } } });
      await prisma.seatHold.deleteMany({ where: { bookingId: { in: bookingIds } } });
      await prisma.booking.deleteMany({ where: { id: { in: bookingIds } } });
    }
    await prisma.notification.deleteMany({ where: { userId: { in: extraIds } } });
    await prisma.refreshToken.deleteMany({ where: { userId: { in: extraIds } } });
    await prisma.travellerProfile.deleteMany({ where: { userId: { in: extraIds } } });
    await prisma.userRole.deleteMany({ where: { userId: { in: extraIds } } });
    await prisma.wishlist.deleteMany({ where: { userId: { in: extraIds } } });
    await prisma.review.deleteMany({ where: { userId: { in: extraIds } } });
    await prisma.supportTicket.deleteMany({ where: { userId: { in: extraIds } } });
    await prisma.auditLog.deleteMany({ where: { actorId: { in: extraIds } } });
    await prisma.user.deleteMany({ where: { id: { in: extraIds } } });
  }

  await prisma.enquiry.deleteMany({ where: { email: { endsWith: "@example.com" } } });
  await prisma.newsletterSubscriber.deleteMany({ where: { email: { endsWith: "@example.com" } } });
  await prisma.coupon.deleteMany({
    where: {
      OR: [{ code: { in: testCoupons } }, { code: { startsWith: "TTD" } }, { code: { startsWith: "DT" } }],
    },
  });
  await prisma.auditLog.deleteMany({ where: { actorId: null } });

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

  const owner = await prisma.user.findUnique({ where: { email: ownerEmail }, select: { id: true } });
  if (owner) {
    await prisma.notification.deleteMany({
      where: {
        userId: owner.id,
        title: { in: ["New booking", "New query received", "Advance payment recorded", "Manual ping"] },
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
