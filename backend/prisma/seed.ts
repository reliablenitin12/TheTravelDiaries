import { PrismaClient, DestinationScope } from "@prisma/client";
import argon2 from "argon2";
import { seedCatalog } from "./seed-catalog.js";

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

const destinations = [
  ["Himachal Pradesh", "himachal-pradesh", DestinationScope.DOMESTIC, "North India", "/places/manali.jpg", "Hill circuits, cafes, and winter roads from Delhi."],
  ["Kashmir", "kashmir", DestinationScope.DOMESTIC, "North India", "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1400&q=80", "Winter valleys, houseboats, and snow days around Srinagar."],
  ["Ladakh", "ladakh", DestinationScope.DOMESTIC, "North India", "/places/pangong.jpg", "High-altitude roads, bike expeditions, and Leh acclimatisation."],
  ["Uttarakhand", "uttarakhand", DestinationScope.DOMESTIC, "North India", "/places/kedarnath.jpg", "Himalayan treks, Auli snow, and Rishikesh closes."],
  ["Rajasthan", "rajasthan", DestinationScope.DOMESTIC, "West India", "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1400&q=80", "Forts, desert nights, and old-city circuits."],
  ["Meghalaya", "meghalaya", DestinationScope.DOMESTIC, "Northeast India", "/places/meghalaya.jpg", "Root bridges, river days, and a Kaziranga window."],
  ["Kerala", "kerala", DestinationScope.DOMESTIC, "South India", "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1400&q=80", "Tea hills, spice country, and backwater nights."],
  ["Thailand", "thailand", DestinationScope.INTERNATIONAL, "Southeast Asia", "https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&w=1400&q=80", "Hosted island departures through Phuket and Krabi."],
  ["Bali", "bali", DestinationScope.INTERNATIONAL, "Southeast Asia", "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1400&q=80", "Ubud days, temples, and coastal evenings."],
  ["Vietnam", "vietnam", DestinationScope.INTERNATIONAL, "Southeast Asia", "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1400&q=80", "Hanoi streets and a Ha Long water window."],
] as const;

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
    defaultAdvancePaise: "100000",
    tagline: "Every Journey Has a Story. Let's Create Yours.",
    brandName: "The Travel Diaries",
    logoUrl: "/brand/logo.jpg",
    heroImageUrl: "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1800&q=80",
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

  for (const [name, slug, scope, region, heroImageUrl, summary] of destinations) {
    const existingDestination = await prisma.destination.findUnique({ where: { slug } });
    if (existingDestination) continue;
    await prisma.destination.create({
      data: {
        name,
        slug,
        scope,
        region,
        summary,
        description: `${summary} The Travel Diaries runs group departures here with a trip captain, listed stays, and fixed dates.`,
        heroImageUrl,
        bestTimeToVisit: scope === "INTERNATIONAL" ? "November to April" : "October to April",
        isPublished: true,
      },
    });
  }

  await seedCatalog();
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
