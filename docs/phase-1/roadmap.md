# Development roadmap

Implementation starts after Phase 1 is accepted. Each later phase ends with a working, testable slice.

## Phase 2 — Project setup

- Monorepo folders: `frontend/`, `backend/`, `docs/`, `docker/`
- Vite React TypeScript app, Tailwind, linting
- Express TypeScript API, Prisma, Docker Compose for Postgres and Redis
- `.env.example`, health checks, base error handling
- CI: install, typecheck, lint, test

## Phase 3 — Public UI

- Brand system, navigation, footer, loading sequence
- Homepage sections with motion and reduced-motion support
- Trip listing, destination pages, trip detail layout
- Static pages and enquiry forms wired to API stubs only until Phase 4 endpoints exist
- Responsive checks on mobile and desktop

Phase 3 UI must consume API contracts. Hardcoded production trip data is not allowed.

## Phase 4 — Backend core

- Auth, users, roles
- Destinations, trips, departures
- Booking quote, seat hold, booking create
- Customer dashboard APIs
- Enquiries, support tickets, notifications skeleton

## Phase 5 — Admin

- Admin login and RBAC
- Analytics overview
- CRUD for catalog, CMS, bookings, customers, coupons, settings
- Uploads, reports, audit log

## Phase 6 — Integrations

- Razorpay live verification path
- Cloudinary uploads
- Email, WhatsApp, SMS adapters
- Google Maps and Analytics when keys exist

## Phase 7 — Testing and hardening

- Auth, booking, webhook, and permission tests
- Responsive and accessibility pass
- Cache, query, and image performance
- Empty, loading, and error states

## Phase 8 — Deployment

- Production Docker/Nginx
- GitHub Actions
- Migrations, backups, monitoring
- Domain and SSL once the domain is known

## Suggested build order inside Phase 3–5

1. Design tokens and layout shell
2. Catalog APIs and trip listing
3. Trip detail and departure selection
4. Auth
5. Booking and payment sandbox
6. Customer dashboard
7. Admin catalog and bookings
8. Remaining CMS and support modules

## Checklist

- [x] Requirements reviewed
- [x] Reference journeys reviewed without copying UI
- [x] Architecture drafted
- [x] Database model drafted
- [x] API contracts drafted
- [x] Auth and RBAC approach drafted
- [x] Roadmap drafted
- [x] Business owner confirms assumptions
- [x] Phase 2 setup
- [ ] Public UI
- [ ] Backend core
- [ ] Admin
- [ ] Integrations
- [ ] Testing
- [ ] Deployment
