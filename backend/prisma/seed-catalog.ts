import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const categories = [
  ["Backpacking", "backpacking"],
  ["Treks", "treks"],
  ["Biking", "biking"],
  ["All Women", "all-women"],
  ["Honeymoon", "honeymoon"],
  ["Weekend", "weekend"],
  ["International", "international"],
  ["Customized", "customized"],
];

const types = [
  ["Group Departure", "group-departure"],
  ["Trek", "trek"],
  ["Bike Expedition", "bike-expedition"],
  ["Private Tour", "private-tour"],
];

type DaySeed = [string, string];

type TripSeed = {
  destination: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  nights: number;
  days: number;
  pickup: string;
  price: number;
  compare?: number;
  badge?: string;
  image: string;
  gallery?: string[];
  featured?: boolean;
  category: string;
  type: string;
  difficulty?: string;
  highlights: string[];
  itinerary: DaySeed[];
};

const trips: TripSeed[] = [
  {
    destination: "kashmir",
    title: "Kashmir Winter Journey",
    slug: "kashmir-winter-journey",
    summary: "Houseboats, Gulmarg snow, and Pahalgam valleys on a guided winter departure.",
    description:
      "A winter Kashmir departure for travellers who want snow, quiet valleys, and a trip captain throughout. The route covers Srinagar, Gulmarg, Pahalgam, and a Sonmarg day outing, with time for local food and slow evenings.",
    nights: 5,
    days: 6,
    pickup: "Srinagar",
    price: 2500000,
    compare: 2650000,
    badge: "Bestseller",
    image: "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1400&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1598091383021-15ddea10925d?auto=format&fit=crop&w=1400&q=80",
      "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=1400&q=80",
    ],
    featured: true,
    category: "backpacking",
    type: "group-departure",
    highlights: [
      "Houseboat or hotel stay in Srinagar with a Dal Lake evening",
      "Gulmarg day for snow views and optional gondola time",
      "Pahalgam valleys with a trip captain throughout",
      "Sonmarg day outing when roads are open",
    ],
    itinerary: [
      ["Arrive in Srinagar", "Meet the group, check in, and start with a short briefing and an evening by Dal Lake."],
      ["Gulmarg day", "Drive to Gulmarg for snow meadows, optional activities, and a return to Srinagar."],
      ["Drive to Pahalgam", "Travel through the valley, check in, and keep the evening free for a riverside walk."],
      ["Pahalgam sightseeing", "Visit nearby valleys as weather allows, then return toward Srinagar."],
      ["Sonmarg excursion", "A day outing to Sonmarg for glacier views, with dinner back in Srinagar."],
      ["Departure day", "Breakfast, checkout, and departure from Srinagar."],
    ],
  },
  {
    destination: "himachal-pradesh",
    title: "Manali Kasol Jibhi Backpacking",
    slug: "manali-kasol-jibhi-backpacking",
    summary: "A classic Himachal circuit with cafes, pine trails, and group travel from Delhi.",
    description:
      "Travel from Delhi into the Himachal hills for Manali, Kasol, and Jibhi. This departure is built for first-time group travellers and solo guests who want a social trip without planning every transfer.",
    nights: 6,
    days: 7,
    pickup: "Delhi",
    price: 1850000,
    compare: 1950000,
    badge: "Bestseller",
    image: "/places/manali.jpg",
    gallery: ["/places/kasol.jpg", "/places/manali.jpg"],
    featured: true,
    category: "backpacking",
    type: "group-departure",
    highlights: ["Overnight Volvo from Delhi", "Manali local day", "Kasol and Chalal walks", "Jibhi forest stay"],
    itinerary: [
      ["Depart Delhi", "Board the overnight Volvo and meet the rest of the group on the way north."],
      ["Arrive in Manali", "Check in, rest, and take an easy evening around Mall Road or Old Manali."],
      ["Manali local day", "Visit nearby viewpoints and cafes, with free time for optional activities."],
      ["Manali to Kasol", "Drive to Kasol, check in, and walk toward Chalal if the group is up for it."],
      ["Kasol to Jibhi", "Move to Jibhi for a quieter forest stay and a short village walk."],
      ["Jibhi to Delhi", "Start the return journey and board the overnight Volvo."],
      ["Arrive in Delhi", "Reach Delhi in the morning and close the departure."],
    ],
  },
  {
    destination: "himachal-pradesh",
    title: "All Women Himachal Backpacking",
    slug: "all-women-himachal-backpacking",
    summary: "A women-only Himachal departure led by a woman trip captain.",
    description:
      "The same Manali, Kasol, and Jibhi route, reserved for women travellers and led by a woman captain. The pace leaves room for cafes, short walks, and group time.",
    nights: 6,
    days: 7,
    pickup: "Delhi",
    price: 1850000,
    compare: 1950000,
    badge: "All Women",
    image: "/places/kasol.jpg",
    gallery: ["/places/kasol.jpg", "/places/manali.jpg"],
    featured: true,
    category: "all-women",
    type: "group-departure",
    highlights: ["Women-only group", "Woman trip captain", "Manali, Kasol, and Jibhi", "Shared stays and transfers"],
    itinerary: [
      ["Depart Delhi", "Meet the captain and board the overnight Volvo with the women-only group."],
      ["Arrive in Manali", "Check in, rest, and take a gentle first evening in town."],
      ["Manali local day", "Sightseeing, cafes, and optional activities at a comfortable pace."],
      ["Kasol stay", "Drive to Kasol and spend the evening by the river."],
      ["Jibhi stay", "Move to Jibhi for forest air and a slower day."],
      ["Return overnight", "Drive back and board the Volvo to Delhi."],
      ["Arrive in Delhi", "Reach Delhi and close the departure."],
    ],
  },
  {
    destination: "meghalaya",
    title: "Meghalaya and Kaziranga Trail",
    slug: "meghalaya-kaziranga-trail",
    summary: "Living root bridges, river days, and a Kaziranga safari window.",
    description:
      "A northeast departure from Guwahati covering Meghalaya's waterfalls and villages, then a Kaziranga safari window. Built for travellers who want forest, rain, and a small group.",
    nights: 6,
    days: 7,
    pickup: "Guwahati",
    price: 2800000,
    compare: 2950000,
    badge: "Bestseller",
    image: "/places/meghalaya.jpg",
    gallery: ["/places/meghalaya.jpg", "/places/dawki.jpg", "/places/nohkalikai.jpg"],
    featured: true,
    category: "backpacking",
    type: "group-departure",
    highlights: ["Shillong arrival", "Root bridges and waterfalls", "Dawki river day", "Kaziranga safari window"],
    itinerary: [
      ["Arrive in Guwahati", "Meet the captain and drive toward Shillong."],
      ["Shillong local day", "Cafes, viewpoints, and an easy first full day in the hills."],
      ["Root bridges and villages", "Walk to living root bridges and nearby village trails."],
      ["Dawki and river day", "Visit the clear river belt and return for the night."],
      ["Drive to Kaziranga", "Transfer toward Kaziranga and settle in near the park."],
      ["Safari window", "Morning safari as permits allow, then start the return toward Guwahati."],
      ["Departure from Guwahati", "Breakfast and departure from Guwahati."],
    ],
  },
  {
    destination: "uttarakhand",
    title: "Kedarkantha Winter Trek",
    slug: "kedarkantha-winter-trek",
    summary: "A snow trek with camping, a summit morning, and a Sankri base.",
    description:
      "A winter trek into Kedarkantha with camping nights, a summit push, and a support team on trail. Suitable for first-time Himalayan trekkers who can walk consecutive days.",
    nights: 4,
    days: 5,
    pickup: "Sankri",
    price: 750000,
    compare: 800000,
    badge: "Trek",
    image: "/places/kedarkantha.jpg",
    featured: true,
    category: "treks",
    type: "trek",
    difficulty: "Moderate",
    highlights: ["Sankri base camp briefing", "Forest camps in snow", "Summit morning", "Support team on trail"],
    itinerary: [
      ["Arrive in Sankri", "Reach the base village, collect kit notes, and attend the trek briefing."],
      ["Sankri to Juda ka Talab", "Trek through forest to the first camp."],
      ["Juda ka Talab to Kedarkantha base", "Climb to the higher camp and rest early for summit day."],
      ["Summit and descend", "Start before dawn for the summit, then descend toward Sankri."],
      ["Depart Sankri", "Breakfast and departure from the base village."],
    ],
  },
  {
    destination: "uttarakhand",
    title: "Kuari Pass Trek",
    slug: "kuari-pass-trek",
    summary: "A ridge trek with wide Himalayan views and village trails.",
    description:
      "A winter-to-spring Kuari Pass trek from the Joshimath belt, with camping nights and a high ridge walk. Built for trekkers who want long views without a technical climb.",
    nights: 5,
    days: 6,
    pickup: "Joshimath",
    price: 930000,
    compare: 980000,
    badge: "Trek",
    image: "/places/kuari.jpg",
    category: "treks",
    type: "trek",
    difficulty: "Moderate",
    highlights: ["Village trail start", "Ridge camps", "Kuari Pass views", "Trek captain and cook team"],
    itinerary: [
      ["Arrive in Joshimath", "Meet the team and transfer toward the trailhead village."],
      ["First camp", "Trek to the first forest camp."],
      ["Ridge camp", "Climb toward the ridge with wider mountain views."],
      ["Kuari Pass day", "Cross the pass as weather allows and descend to camp."],
      ["Descend to roadhead", "Walk down and transfer back toward Joshimath."],
      ["Departure", "Breakfast and departure from Joshimath."],
    ],
  },
  {
    destination: "rajasthan",
    title: "Rajasthan Desert Circuit",
    slug: "rajasthan-desert-circuit",
    summary: "Jaipur, Jodhpur, Jaisalmer, and Udaipur on one group departure.",
    description:
      "A Rajasthan circuit for travellers who want forts, old cities, and a desert night. The departure starts and ends in Jaipur.",
    nights: 7,
    days: 8,
    pickup: "Jaipur",
    price: 2750000,
    compare: 2950000,
    image: "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1400&q=80",
    category: "backpacking",
    type: "group-departure",
    highlights: ["Jaipur old city", "Jodhpur fort views", "Jaisalmer desert night", "Udaipur lakes"],
    itinerary: [
      ["Arrive in Jaipur", "Meet the group and take an evening in the old city."],
      ["Jaipur sightseeing", "Forts, markets, and a full day in Jaipur."],
      ["Drive to Jodhpur", "Travel west and check in for a blue-city evening."],
      ["Jodhpur to Jaisalmer", "Continue to Jaisalmer and settle near the fort town."],
      ["Desert night", "Visit the dunes for sunset and a desert camp or hotel night."],
      ["Drive to Udaipur", "Travel south to Udaipur and rest by the lake city."],
      ["Udaipur local day", "Boat or old-city time, then start the return toward Jaipur."],
      ["Depart Jaipur", "Reach Jaipur and close the departure."],
    ],
  },
  {
    destination: "kerala",
    title: "Kerala Backwaters and Hills",
    slug: "kerala-backwaters-and-hills",
    summary: "Munnar tea country, Thekkady, and an Alleppey houseboat night.",
    description:
      "A Kerala departure covering hill stations, a spice trail, and a backwater night. Designed as a slower group holiday with shared transfers.",
    nights: 7,
    days: 8,
    pickup: "Kochi",
    price: 3200000,
    compare: 3450000,
    badge: "New",
    image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1400&q=80",
    category: "honeymoon",
    type: "group-departure",
    highlights: ["Kochi arrival", "Munnar tea hills", "Thekkady spice country", "Alleppey houseboat night"],
    itinerary: [
      ["Arrive in Kochi", "Meet the captain and spend the first evening in Kochi."],
      ["Drive to Munnar", "Climb into tea country and check in."],
      ["Munnar local day", "Viewpoints, plantations, and a slower hill day."],
      ["Drive to Thekkady", "Move to spice country with optional lake time."],
      ["Thekkady to Alleppey", "Transfer to the backwaters and board the houseboat."],
      ["Houseboat morning", "Cruise, disembark, and continue toward the coast or Kochi belt."],
      ["Coast or Kochi day", "A free-paced day before the closing night."],
      ["Depart Kochi", "Breakfast and departure from Kochi."],
    ],
  },
  {
    destination: "ladakh",
    title: "Ladakh Bike Expedition",
    slug: "ladakh-bike-expedition",
    summary: "High passes, support vehicle, and a marshal-led riding group.",
    description:
      "A Ladakh riding departure with backup vehicle, oxygen checks, and daily briefings. Built for riders who want high-altitude roads with a support crew.",
    nights: 8,
    days: 9,
    pickup: "Leh",
    price: 4100000,
    compare: 4350000,
    badge: "Biking",
    image: "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1400&q=80",
    gallery: [
      "https://images.unsplash.com/photo-1581793745862-99fde7fa73d2?auto=format&fit=crop&w=1400&q=80",
      "/places/pangong.jpg",
    ],
    featured: true,
    category: "biking",
    type: "bike-expedition",
    difficulty: "Challenging",
    highlights: ["Acclimatisation day in Leh", "Backup vehicle", "High-pass riding days", "Marshal and mechanic support"],
    itinerary: [
      ["Arrive in Leh", "Rest, hydrate, and attend the ride briefing. No long ride on day one."],
      ["Leh local acclimatisation", "Short rides around Leh and bike checks."],
      ["Sham valley ride", "A first riding day through nearby villages."],
      ["Nubra via Khardung La", "Cross the high pass and descend to Nubra, weather permitting."],
      ["Nubra local day", "Dunes, villages, and a slower recovery day."],
      ["Nubra to Pangong", "Ride toward Pangong with support vehicle cover."],
      ["Pangong to Leh", "Return to Leh over the Chang La route as conditions allow."],
      ["Buffer day in Leh", "Keep a buffer for weather, rest, or a short local ride."],
      ["Depart Leh", "Bike handover and departure from Leh."],
    ],
  },
  {
    destination: "uttarakhand",
    title: "Auli Chopta Rishikesh Weekend",
    slug: "auli-chopta-rishikesh",
    summary: "Snow meadows, a Chopta walk, and a Rishikesh close.",
    description:
      "A Uttarakhand departure from Delhi covering Auli, Chopta, and Rishikesh. A mix of mountain air and a riverside finish.",
    nights: 7,
    days: 8,
    pickup: "Delhi",
    price: 2150000,
    compare: 2250000,
    image: "/places/auli.jpg",
    gallery: ["/places/auli.jpg", "/places/chopta.jpg"],
    category: "weekend",
    type: "group-departure",
    highlights: ["Delhi departure", "Auli snow meadows", "Chopta walks", "Rishikesh riverside close"],
    itinerary: [
      ["Depart Delhi", "Leave Delhi and drive toward the hills."],
      ["Arrive in Joshimath belt", "Check in and rest after the long drive."],
      ["Auli day", "Visit Auli for meadows and mountain views."],
      ["Drive to Chopta", "Move toward Chopta and take a short evening walk."],
      ["Chopta local day", "Forest walks and a slower mountain day."],
      ["Drive to Rishikesh", "Descend to Rishikesh and settle by the river."],
      ["Rishikesh day", "Ghats, cafes, and optional rafting if the season allows."],
      ["Return to Delhi", "Drive back to Delhi and close the departure."],
    ],
  },
  {
    destination: "himachal-pradesh",
    title: "Winter Spiti Circuit",
    slug: "winter-spiti-circuit",
    summary: "High-altitude villages, snow roads, and a small winter group.",
    description:
      "A winter Spiti departure from Delhi for travellers who want monasteries, snow roads, and a captain used to high-altitude pacing.",
    nights: 8,
    days: 9,
    pickup: "Delhi",
    price: 2300000,
    compare: 2400000,
    badge: "Bestseller",
    image: "/places/spiti.jpg",
    featured: true,
    category: "backpacking",
    type: "group-departure",
    difficulty: "Challenging",
    highlights: ["Shimla or Manali approach as roads allow", "High-altitude village stays", "Monastery visits", "Captain-led winter pacing"],
    itinerary: [
      ["Depart Delhi", "Start the overnight journey toward Himachal."],
      ["Arrive in the hills", "Check in and rest at a lower altitude stop."],
      ["Enter the Spiti belt", "Drive as roads allow and keep the day slow."],
      ["Village and monastery day", "Visit nearby villages and a monastery."],
      ["High valley day", "A second Spiti day with short walks and warm indoor evenings."],
      ["Kaza or circuit stay", "Continue the circuit as weather and roads permit."],
      ["Start the return", "Begin driving back toward a lower town."],
      ["Return overnight", "Board the overnight Volvo toward Delhi."],
      ["Arrive in Delhi", "Reach Delhi and close the departure."],
    ],
  },
  {
    destination: "thailand",
    title: "Thailand Island Escape",
    slug: "thailand-island-escape",
    summary: "Phuket and Krabi island days on a hosted international departure.",
    description:
      "An international group departure through Phuket and Krabi with hosted transfers, island days, and free evenings.",
    nights: 6,
    days: 7,
    pickup: "Phuket",
    price: 5350000,
    compare: 5700000,
    badge: "International",
    image: "https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&w=1400&q=80",
    featured: true,
    category: "international",
    type: "group-departure",
    highlights: ["Phuket arrival", "Island hopping day", "Krabi cliffs and beaches", "Hosted group transfers"],
    itinerary: [
      ["Arrive in Phuket", "Airport pickup window, check in, and meet the group."],
      ["Phuket local day", "Old town or beach time with a hosted evening."],
      ["Island day", "A full island-hopping day as sea conditions allow."],
      ["Transfer to Krabi", "Move to Krabi and settle in for the evening."],
      ["Krabi island day", "Boat day around nearby islands."],
      ["Free or optional day", "Keep a lighter day for rest or optional activities."],
      ["Departure from Krabi or Phuket", "Checkout and airport transfer window."],
    ],
  },
  {
    destination: "bali",
    title: "Bali Group Journey",
    slug: "bali-group-journey",
    summary: "Ubud, cliffs, and beach evenings on a hosted Bali departure.",
    description:
      "A Bali group journey with temple visits, Ubud days, and coastal evenings. Suitable for first international group trips.",
    nights: 7,
    days: 8,
    pickup: "Bali",
    price: 6200000,
    compare: 6550000,
    badge: "International",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1400&q=80",
    category: "international",
    type: "group-departure",
    highlights: ["Ubud stay", "Temple and rice-terrace day", "Coastal evenings", "Hosted transfers"],
    itinerary: [
      ["Arrive in Bali", "Airport pickup window and hotel check-in."],
      ["Ubud day", "Temples, cafes, and a first full day inland."],
      ["Rice terrace and villages", "A countryside day around Ubud."],
      ["Move to the coast", "Transfer toward the beach belt."],
      ["Coastal day", "Beach time and an easy group evening."],
      ["Optional activity day", "Keep space for water sports or a free day."],
      ["Last Bali evening", "A closing dinner and packing time."],
      ["Departure", "Checkout and airport transfer window."],
    ],
  },
  {
    destination: "vietnam",
    title: "Vietnam Discovery",
    slug: "vietnam-discovery",
    summary: "Hanoi streets, Ha Long water, and a hosted north-to-coast route.",
    description:
      "A Vietnam departure covering Hanoi and Ha Long with hosted transfers and a small group pace.",
    nights: 6,
    days: 7,
    pickup: "Hanoi",
    price: 5800000,
    compare: 6100000,
    image: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1400&q=80",
    category: "international",
    type: "group-departure",
    highlights: ["Hanoi old quarter", "Ha Long overnight cruise window", "Hosted transfers", "Small group pace"],
    itinerary: [
      ["Arrive in Hanoi", "Airport pickup window and old-quarter evening."],
      ["Hanoi city day", "Street food, lakes, and a hosted city walk."],
      ["Drive to Ha Long", "Transfer to the bay and board as cruise timings allow."],
      ["Ha Long morning", "Morning on the water, then return toward Hanoi or a nearby stay."],
      ["Free or Ninh Binh day", "A countryside or free day depending on the season plan."],
      ["Last Hanoi evening", "Markets, packing, and a closing group meal."],
      ["Departure", "Checkout and airport transfer window."],
    ],
  },
];

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

const cancellationPolicy =
  "Cancel 30 or more days before departure for a credit note of the trip amount after the booking advance. 29 to 21 days: 25% of the trip amount. 20 to 15 days: 50%. 14 days or less: no refund. Seat transfer to another traveller is allowed up to 7 days before departure, subject to availability.";

export async function seedCatalog() {
  for (const [name, slug] of categories) {
    await prisma.tripCategory.upsert({ where: { slug }, update: { name }, create: { name, slug } });
  }
  for (const [name, slug] of types) {
    await prisma.tripType.upsert({ where: { slug }, update: { name }, create: { name, slug } });
  }

  const roomTypes = [
    ["Double", 2],
    ["Triple", 3],
    ["Quad", 4],
  ] as const;
  for (const [name, occupancy] of roomTypes) {
    await prisma.roomType.upsert({ where: { name }, update: { occupancy }, create: { name, occupancy } });
  }

  const rooms = await prisma.roomType.findMany();
  const roomByName = Object.fromEntries(rooms.map((room) => [room.name, room]));

  for (const item of trips) {
    const destination = await prisma.destination.findUniqueOrThrow({ where: { slug: item.destination } });
    const existingTrip = await prisma.trip.findUnique({ where: { slug: item.slug } });
    if (existingTrip) continue;
    const trip = await prisma.trip.create({
      data: {
        destinationId: destination.id,
        title: item.title,
        slug: item.slug,
        summary: item.summary,
        description: item.description,
        durationNights: item.nights,
        durationDays: item.days,
        difficulty: item.difficulty ?? "Easy to moderate",
        minAge: 18,
        maxAge: 40,
        maxGroupSize: 18,
        pickupLocation: item.pickup,
        dropLocation: item.pickup,
        startingPricePaise: item.price,
        compareAtPricePaise: item.compare,
        badge: item.badge,
        heroImageUrl: item.image,
        highlights: item.highlights,
        thingsToCarry:
          item.type === "trek"
            ? "Layered clothing, trekking shoes, rain cover, water bottle, personal medicines, and a small daypack."
            : "Comfortable walking shoes, a light jacket, identity proof, personal medicines, and a daypack.",
        cancellationPolicy,
        isFeatured: Boolean(item.featured),
        status: "PUBLISHED",
        advancePerPersonPaise: 100000,
      },
    });

    const category = await prisma.tripCategory.findUniqueOrThrow({ where: { slug: item.category } });
    const type = await prisma.tripType.findUniqueOrThrow({ where: { slug: item.type } });
    await prisma.tripCategoryMap.upsert({
      where: { tripId_categoryId: { tripId: trip.id, categoryId: category.id } },
      update: {},
      create: { tripId: trip.id, categoryId: category.id },
    });
    await prisma.tripTypeMap.upsert({
      where: { tripId_typeId: { tripId: trip.id, typeId: type.id } },
      update: {},
      create: { tripId: trip.id, typeId: type.id },
    });

    await prisma.tripImage.deleteMany({ where: { tripId: trip.id } });
    const images = [item.image, ...(item.gallery ?? [])];
    await prisma.tripImage.createMany({
      data: images.map((url, index) => ({ tripId: trip.id, url, alt: item.title, sortOrder: index })),
    });

    await prisma.itineraryDay.deleteMany({ where: { tripId: trip.id } });
    for (const [index, [title, description]] of item.itinerary.entries()) {
      const day = index + 1;
      await prisma.itineraryDay.create({
        data: {
          tripId: trip.id,
          dayNumber: day,
          title,
          description,
          meals: day === 1 ? "Dinner" : day === item.days ? "Breakfast" : "Breakfast and dinner",
          accommodation: day === item.days ? "Checkout" : "Twin or triple sharing stay",
        },
      });
    }

    await prisma.inclusion.deleteMany({ where: { tripId: trip.id } });
    await prisma.exclusion.deleteMany({ where: { tripId: trip.id } });
    await prisma.inclusion.createMany({
      data: [
        { tripId: trip.id, label: "Stay on sharing basis as per itinerary" },
        { tripId: trip.id, label: "Breakfast and dinner on tour days" },
        { tripId: trip.id, label: "Local transfers listed in the itinerary" },
        { tripId: trip.id, label: "Trip captain throughout the departure" },
        { tripId: trip.id, label: "First-aid support on the departure" },
      ],
    });
    await prisma.exclusion.createMany({
      data: [
        { tripId: trip.id, label: "Flights or trains to the pickup point" },
        { tripId: trip.id, label: "Lunch and personal expenses" },
        { tripId: trip.id, label: "Optional adventure activities" },
        { tripId: trip.id, label: "GST and anything not listed in inclusions" },
      ],
    });

    await prisma.tripFaq.deleteMany({ where: { tripId: trip.id } });
    await prisma.tripFaq.createMany({
      data: [
        {
          tripId: trip.id,
          question: "Can I join this trip alone?",
          answer: "Yes. Most seats on this departure are taken by solo travellers joining a group.",
        },
        {
          tripId: trip.id,
          question: "What is the pickup point?",
          answer: `The departure starts and ends in ${item.pickup}. Reach the meeting point at the time shared after booking.`,
        },
        {
          tripId: trip.id,
          question: "How much do I pay to reserve a seat?",
          answer: "Pay ₹1,000 advance per person to reserve. The remaining amount is due before departure.",
        },
      ],
    });

    const occupancyPrices = [
      ["Triple", item.price],
      ["Double", item.price + 250000],
      ["Quad", Math.max(item.price - 100000, 100000)],
    ] as const;
    for (const [name, adultPricePaise] of occupancyPrices) {
      const room = roomByName[name];
      await prisma.tripPricing.upsert({
        where: { tripId_roomTypeId: { tripId: trip.id, roomTypeId: room.id } },
        update: { adultPricePaise },
        create: { tripId: trip.id, roomTypeId: room.id, adultPricePaise },
      });
    }

    const existingBookings = await prisma.booking.count({ where: { tripId: trip.id } });
    if (existingBookings === 0) {
      await prisma.departureBatch.deleteMany({ where: { tripId: trip.id } });
    }
    const starts = [
      new Date("2026-12-26T04:00:00.000Z"),
      new Date("2027-01-09T04:00:00.000Z"),
      new Date("2027-02-06T04:00:00.000Z"),
      new Date("2027-03-13T04:00:00.000Z"),
    ];
    if (existingBookings === 0) {
      for (const [index, start] of starts.entries()) {
        await prisma.departureBatch.create({
          data: {
            tripId: trip.id,
            startDate: start,
            endDate: addDays(start, item.nights),
            pickupLocation: item.pickup,
            capacity: 18,
            seatsAvailable: index === 0 ? 4 : 12,
            status: index === 0 ? "FILLING_FAST" : "OPEN",
          },
        });
      }
    }
  }

  const faqs = [
    ["How do I book a trip?", "Open a trip, choose a departure and occupancy, add traveller details, and reserve with ₹1,000 advance per person."],
    ["Can I join as a solo traveller?", "Yes. Most group departures are built for solo travellers as well as friends."],
    ["Are women-only trips available?", "Yes. Selected departures are women-only and led by a woman trip captain."],
    ["What does the price include?", "Stays, listed meals, local transfers, and the trip captain. Check each trip for the exact list."],
    ["Can you plan a custom or corporate trip?", "Yes. Send dates, destination, group size, and budget, and the team will plan a private itinerary."],
    ["How does cancellation work?", "Cancellation slabs depend on how close the request is to departure. The trip page lists the current policy."],
    ["What is the usual group size?", "Backpacking groups usually stay within 12 to 18 travellers. Trek groups follow the batch capacity on the trip page."],
    ["Are there hidden costs?", "The listed price covers the inclusions on the trip page. Lunch, personal spends, and optional activities stay extra."],
  ];
  if ((await prisma.faq.count()) === 0) {
    for (const [index, [question, answer]] of faqs.entries()) {
      await prisma.faq.create({ data: { question, answer, sortOrder: index, isPublished: true } });
    }
  }

  const testimonials = [
    ["Ananya Rao", "I joined the Kashmir winter departure alone and never felt alone. The captain kept the group easy and safe.", "Kashmir Winter Journey"],
    ["Rohit Sen", "The Himachal trip was well paced. Stays were clean and the group mixed quickly.", "Manali Kasol Jibhi Backpacking"],
    ["Meera Kapoor", "The women-only Himachal departure felt comfortable from day one. I would travel this way again.", "All Women Himachal Backpacking"],
    ["Kabir Shah", "Kedarkantha was cold, clear, and well supported. The summit morning was worth the early start.", "Kedarkantha Winter Trek"],
  ];
  if ((await prisma.testimonial.count()) === 0) {
    for (const [index, [authorName, quote, tripName]] of testimonials.entries()) {
      await prisma.testimonial.create({
        data: { authorName, quote, tripName, isPublished: true, sortOrder: index },
      });
    }
  }

  const owner = await prisma.user.findUnique({ where: { email: "workwiththetraveldiaries@gmail.com" } });
  if (owner && (await prisma.review.count()) === 0) {
    const reviewTrips = await prisma.trip.findMany({ orderBy: { title: "asc" } });
    for (const trip of reviewTrips) {
      await prisma.review.create({
        data: {
          userId: owner.id,
          tripId: trip.id,
          rating: 5,
          body: `A well-run ${trip.title} departure with clear planning and a captain who stayed with the group.`,
          isPublished: true,
        },
      });
    }
  }

  const blogs = [
    [
      "how-to-choose-a-winter-trip",
      "How to choose a winter trip",
      "A practical way to pick between Kashmir snow, a Himachal circuit, and a Himalayan trek.",
      "Start with the number of days you can take, then decide whether you want a hotel circuit, a social backpacking group, or a camping trek. Kashmir suits travellers who want snow without walking every day. Himachal circuits suit first group trips. Treks suit people who can walk consecutive days with a pack.",
    ],
    [
      "solo-travel-on-group-departures",
      "Solo travel on group departures",
      "What to expect when you join a group trip alone, from room sharing to the first evening.",
      "Most seats on our group departures are taken by people travelling alone. Rooms are shared by occupancy, the captain introduces the group on day one, and you can keep as much or as little social time as you want after the planned activities.",
    ],
    [
      "what-to-pack-for-a-himalayan-trek",
      "What to pack for a Himalayan trek",
      "A short packing list for winter trails, camps, and cold mornings.",
      "Carry broken-in trekking shoes, warm layers, a rain cover, a refillable bottle, sunscreen, and personal medicines. Keep the daypack light. The trip page lists anything extra for that trail.",
    ],
  ];
  for (const [slug, title, excerpt, body] of blogs) {
    const existingBlog = await prisma.blog.findUnique({ where: { slug } });
    if (existingBlog) continue;
    await prisma.blog.create({
      data: {
        slug,
        title,
        excerpt,
        body,
        isPublished: true,
        publishedAt: new Date(),
      },
    });
  }

  const existingCoupon = await prisma.coupon.findUnique({ where: { code: "TTD500" } });
  if (!existingCoupon) {
    await prisma.coupon.create({
      data: {
        code: "TTD500",
        description: "₹500 off a new booking",
        amountOffPaise: 50000,
        isActive: true,
      },
    });
  }

  const pages = [
    [
      "cancellation-policy",
      "Cancellation policy",
      cancellationPolicy,
    ],
    [
      "privacy-policy",
      "Privacy policy",
      "The Travel Diaries uses your name, phone, email, and booking details to plan trips, send booking updates, and respond to queries. We do not sell traveller data. Payment details are handled by the payment partner once checkout is connected.",
    ],
    [
      "terms",
      "Terms of booking",
      "A seat is reserved after the advance is received. Remaining payment is due before departure. Itineraries can change if weather, roads, or local conditions require it. Travellers must carry a valid identity proof.",
    ],
    [
      "about",
      "About The Travel Diaries",
      "The Travel Diaries plans group departures, treks, bike journeys, women-only trips, and private holidays. Amit Kumar and the team help travellers pick a date, join a group, and move through the trip with a captain on ground.\n\nCall or WhatsApp +91 91033 69258, or write to workwiththetraveldiaries@gmail.com.",
    ],
    [
      "customized",
      "Customized trips",
      "Share destination, dates, group size, and budget. We will plan a private itinerary.",
    ],
    [
      "corporate",
      "Corporate and college trips",
      "Tell us the group size, dates, and destination. We will plan a hosted departure for your team or campus.",
    ],
    [
      "contact",
      "Contact us",
      "Call +91 91033 69258, WhatsApp the same number, or send a query.",
    ],
  ] as const;
  for (const [key, title, body] of pages) {
    const existingPage = await prisma.websiteContent.findUnique({ where: { key } });
    if (!existingPage) await prisma.websiteContent.create({ data: { key, title, body } });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seedCatalog()
    .then(() => prisma.$disconnect())
    .catch(async (error) => {
      console.error(error);
      await prisma.$disconnect();
      process.exit(1);
    });
}
