import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";
import { seedPages } from "./seed-pages.js";

const prisma = new PrismaClient();

const permissions = [
  "admin.access",
  "trips.manage",
  "bookings.manage",
  "customers.manage",
  "content.manage",
  "support.manage",
  "settings.manage",
  "roles.manage",
];

const roles: Record<string, string[]> = {
  SUPER_ADMIN: permissions,
  ADMIN: permissions.filter((key) => key !== "roles.manage"),
  OPERATIONS_MANAGER: ["admin.access", "trips.manage", "bookings.manage", "customers.manage"],
  BOOKING_MANAGER: ["admin.access", "bookings.manage", "customers.manage"],
  CONTENT_MANAGER: ["admin.access", "content.manage", "trips.manage"],
  SUPPORT_EXECUTIVE: ["admin.access", "support.manage", "customers.manage"],
};

async function main() {
  for (const key of permissions) {
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, description: key },
    });
  }

  for (const [name, keys] of Object.entries(roles)) {
    const role = await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name, description: name.replaceAll("_", " ") },
    });

    for (const key of keys) {
      const permission = await prisma.permission.findUniqueOrThrow({ where: { key } });
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
    }
  }

  const seedPassword = process.env.SEED_ADMIN_PASSWORD ?? (process.env.NODE_ENV === "production" ? "" : "ChangeMeNow!23");
  if (!seedPassword) {
    throw new Error("SEED_ADMIN_PASSWORD is required in production");
  }
  const passwordHash = await argon2.hash(seedPassword);
  const owner = await prisma.user.upsert({
    where: { email: "workwiththetraveldiaries@gmail.com" },
    update: { fullName: "Amit Kumar", phone: "9103369258" },
    create: {
      email: "workwiththetraveldiaries@gmail.com",
      phone: "9103369258",
      fullName: "Amit Kumar",
      passwordHash,
      emailVerifiedAt: new Date(),
      phoneVerifiedAt: new Date(),
    },
  });

  const superAdmin = await prisma.role.findUniqueOrThrow({ where: { name: "SUPER_ADMIN" } });
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: owner.id, roleId: superAdmin.id } },
    update: {},
    create: { userId: owner.id, roleId: superAdmin.id },
  });

  const settings: Record<string, string> = {
    ownerName: "Amit Kumar",
    phone: "9103369258",
    whatsapp: "9103369258",
    email: "workwiththetraveldiaries@gmail.com",
    defaultAdvancePaise: "100",
    upiId: "8448074258@ybl",
    tagline: "Every Journey Has a Story. Let's Create Yours.",
    brandName: "The Travel Diaries",
    logoUrl: "/brand/logo.jpg",
    heroImageUrl: "/places/manali.jpg",
    heroEyebrow: "The Travel Diaries",
    searchPlaceholder: "Where do you want to go?",
    groupAgeValue: "18-40",
    groupAgeLabel: "Typical group age",
    featuredTitle: "Featured trips",
    bestsellersTitle: "Best sellers",
    upcomingTitle: "Upcoming departures",
    backpackingTitle: "Backpacking",
    treksTitle: "Himalayan treks",
    internationalTitle: "International",
    destinationsTitle: "Destinations",
    customTitle: "Customized and corporate trips",
    customBody: "Private groups, colleges, and companies can ask for a planned itinerary around dates, budget, and pace.",
    customCta: "Request a custom trip",
    corporateCta: "Corporate enquiry",
    valueProp1: "Trip captains",
    valueProp2: "Safe group travel",
    valueProp3: "Clear pricing",
    valueProp4: "Support on call",
    storiesTitle: "Traveller stories",
    blogsTitle: "Travel notes",
    faqTitle: "Have any doubts?",
    tripsPageTitle: "Explore trips",
    tripsPageIntro: "Filter by destination, month, budget, and trip style.",
  };

  for (const [key, value] of Object.entries(settings)) {
    const existing = await prisma.businessSetting.findUnique({ where: { key } });
    if (!existing) await prisma.businessSetting.create({ data: { key, value } });
  }

  await seedPages(prisma);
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
