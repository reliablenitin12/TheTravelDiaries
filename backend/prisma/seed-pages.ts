import type { PrismaClient } from "@prisma/client";

const cancellationPolicy =
  "Cancel 30 or more days before departure for a credit note of the trip amount after the booking advance. 29 to 21 days: 25% of the trip amount. 20 to 15 days: 50%. 14 days or less: no refund. Seat transfer to another traveller is allowed up to 7 days before departure, subject to availability.";

export async function seedPages(prisma: PrismaClient) {
  const roomTypes = [
    ["Double", 2],
    ["Triple", 3],
    ["Quad", 4],
  ] as const;
  for (const [name, occupancy] of roomTypes) {
    await prisma.roomType.upsert({ where: { name }, update: { occupancy }, create: { name, occupancy } });
  }

  const pages = [
    ["cancellation-policy", "Cancellation policy", cancellationPolicy],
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
    ["customized", "Customized trips", "Share destination, dates, group size, and budget. We will plan a private itinerary."],
    [
      "corporate",
      "Corporate and college trips",
      "Tell us the group size, dates, and destination. We will plan a hosted departure for your team or campus.",
    ],
    ["contact", "Contact us", "Call +91 91033 69258, WhatsApp the same number, or send a query."],
  ] as const;

  for (const [key, title, body] of pages) {
    const existingPage = await prisma.websiteContent.findUnique({ where: { key } });
    if (!existingPage) await prisma.websiteContent.create({ data: { key, title, body } });
  }
}
