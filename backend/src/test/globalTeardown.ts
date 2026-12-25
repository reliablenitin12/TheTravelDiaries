import dotenv from "dotenv";

dotenv.config({ path: "../.env" });
dotenv.config();

const currentUrl = process.env.DATABASE_URL ?? "";
if (process.env.TEST_DATABASE_URL) {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
} else if (currentUrl.includes("/travel_diaries") && !currentUrl.includes("/travel_diaries_test")) {
  process.env.DATABASE_URL = currentUrl.replace("/travel_diaries", "/travel_diaries_test");
}

const testCoupons = ["TTD500", "OLD500", "SOON500", "OFF10", "USED1", "DEAD500", "FAIL500", "TTDNEW"];

export default async function globalTeardown() {
  const { prisma } = await import("../lib/prisma.js");
  const { clearTestCatalog } = await import("./catalogFixture.js");
  await clearTestCatalog();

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
  await prisma.$disconnect();
}
