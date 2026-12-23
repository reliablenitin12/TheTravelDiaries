# Assumptions and open questions

These assumptions keep Phase 1 moving. Change any of them before Phase 2 if they are wrong.

## Confirmed business contacts

- Owner: Amit Kumar
- Mobile: `9103369258` (display as `+91 91033 69258`)
- WhatsApp: `9103369258` (same number)
- Support email: `workwiththetraveldiaries@gmail.com`
- Default advance: **₹1,000 per person**. Admin can override this per trip later.
- Domain name: not purchased yet. Local and staging URLs will be used until then.
- GSTIN: not available yet. Invoices will omit GST until a number is provided.

These values will seed `BusinessSetting` and appear in the footer, contact page, click-to-call, and WhatsApp buttons.

## Confirmed from the brief

- Brand: The Travel Diaries
- Logo is the primary identity. Sampled field blue is `#1A5096`, with white mark and wordmark.
- Stack: React + Vite + TypeScript, Node.js + Express + TypeScript, PostgreSQL, Prisma, Redis
- Reference site [JustWravel](https://www.justwravel.com/) is used only for business journeys, not visual design
- Admin lives at `/admin` with RBAC
- Payments: Razorpay, server-side verification only
- Integrations stay behind adapters and environment variables

## Business model assumptions

The reference product is a **group-departure travel company**, not a hotel marketplace. The Travel Diaries will follow that model:

1. Catalog of published trips
2. Each trip has one or more dated departure batches with seat capacity
3. Customers book a batch, choose occupancy, add travellers, pay full or advance
4. Custom, corporate, and private-group demand is captured as enquiries, then handled by operations
5. Currency is INR
6. Domestic and international trips are both first-class

## Product assumptions

| Topic | Assumption |
| --- | --- |
| Frontend apps | One React app serves the public site, customer dashboard, and `/admin` |
| SEO | Stay on Vite as specified. Public trip, destination, and blog pages are prerendered at build time. A later move to SSR is possible if SEO needs grow |
| Auth cookies | Access JWT in memory or short-lived cookie; refresh token in `httpOnly`, `Secure`, `SameSite=Lax` cookie with rotation |
| Guest booking | A customer account is required before payment, so bookings, invoices, and refunds have an owner |
| Advance payment | Default ₹1,000 per person. Remainder due before departure. Admin can change the amount per trip |
| Seat hold | Seats are held for 15 minutes after checkout starts, then released if payment does not complete |
| Media | Cloudinary in production. Local/dev can use a stub adapter until credentials exist |
| Email / WhatsApp / SMS | Adapters with a no-op or log driver in development. Missing credentials never block local booking tests |
| Google login | Optional, Phase 6 |
| Maps | Google Maps on destination and trip pages when a key is configured |
| Analytics | Google Analytics loaded only when a measurement ID is configured |
| Content | Homepage sections, banners, FAQs, blogs, and policies are admin-managed. Seed data is development-only |
| Languages | English first |
| Timezone | Store UTC, display Asia/Kolkata |

## Design assumptions

- Palette is built from logo blue `#1A5096`, midnight navy, soft white, mist grey, and one warm accent (proposed: muted saffron `#C9842A`)
- Photography will use licensed or owned images. Seed images will be clearly marked as placeholders
- Motion uses GSAP and Framer Motion, and honours `prefers-reduced-motion`

## Deferred until later

- Domain name: purchase later. Deployment will use a temporary host until then.
- GSTIN: add later. Do not print a GST number on invoices until it exists.
- Registered business address
- Legal business name and final invoice format

## Open questions for the business owner

1. Whether children are sold on all trips or only selected trips
2. Whether all-women / women-led departures should be a first-class trip flag
3. First Super Admin login email. Proposed: `workwiththetraveldiaries@gmail.com` for Amit Kumar

Development can proceed without the remaining answers.
