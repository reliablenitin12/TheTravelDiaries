# System architecture

## Goal

Build a working travel business platform: public discovery and booking, customer accounts, and an admin system that can run daily operations without code changes.

## High-level design

```text
Browser
  ├─ Public site          /
  ├─ Customer dashboard   /account
  └─ Admin                /admin
        │
        ▼
React + Vite (TypeScript)
  TanStack Query · React Router · RHF + Zod
        │  HTTPS / REST  /api/v1
        │  Socket.IO     /realtime
        ▼
Nginx
        ▼
Express API (TypeScript)
  ├─ Auth / RBAC
  ├─ Catalog, booking, payments
  ├─ CMS, enquiries, support
  └─ Integration adapters
        │
        ├─ PostgreSQL  (source of truth)
        ├─ Redis       (cache, OTP, rate limit, seat-hold TTL, queues)
        └─ Workers     (email, WhatsApp, SMS, reminders, reconciliation)
```

Frontend and backend deploy independently. Docker Compose runs Postgres, Redis, API, worker, and Nginx for local and production-like environments.

## Runtime components

| Component | Responsibility |
| --- | --- |
| `frontend` | Public pages, customer dashboard, admin UI |
| `backend` API | REST, auth, validation, webhooks, Socket.IO |
| `backend` worker | Notifications, reminders, payment reconciliation, cache invalidation |
| PostgreSQL | Users, catalog, bookings, payments, content, audit |
| Redis | Public catalog cache, OTP, rate limits, seat holds, job locks |
| Nginx | TLS termination, static frontend, reverse proxy to API |

## Frontend architecture

Feature-based modules under `frontend/src/features`. Shared UI stays in `components`. Server state lives in TanStack Query. Forms use React Hook Form + Zod.

Route groups:

- Public: home, trips, destinations, blogs, policies, custom trip, contact
- Auth: login, register, OTP, reset password
- Customer: `/account/*`
- Admin: `/admin/*`, lazy-loaded, role-gated

Public trip, destination, and blog routes are prerendered. Authenticated routes stay client-rendered.

## Backend architecture

Each domain is a module with `routes`, `controller`, `service`, `repository`, and `schema`. Controllers stay thin. Business rules live in services. Prisma access lives in repositories.

Cross-cutting layers:

- `config` — typed environment
- `middleware` — auth, RBAC, rate limit, request ID, error handler
- `integrations` — Razorpay, Cloudinary, email, WhatsApp, SMS, Maps
- `jobs` — queue consumers
- `docs` — OpenAPI

## Module breakdown

### Public experience

Home, trip search, destination pages, trip detail, custom trip enquiry, blogs, reviews, static/policy pages, newsletter.

### Identity

Customer registration, email/password, mobile OTP, refresh rotation, password reset, optional Google login later.

### Commerce

Departures, occupancy pricing, coupons, seat holds, bookings, Razorpay orders, webhook verification, invoices, cancellations, refunds.

### Customer operations

Profile, travellers, wishlist, bookings, payments, tickets, notifications, reviews.

### Admin operations

Analytics, trips, destinations, batches, bookings, customers, CMS, coupons, enquiries, support, refunds, settings, roles.

### Communications

Template-driven email, WhatsApp, SMS, in-app notifications. Every channel can be disabled by config.

## Authentication and authorization

- Passwords hashed with Argon2id
- Access token: 15 minutes
- Refresh token: rotating, hashed at rest, revoked on logout and reuse detection
- OTP stored in Redis with TTL and attempt limits
- RBAC permissions checked on every admin route
- Super Admin is the only unrestricted role
- Customer routes require an authenticated customer; a customer cannot read another customer's booking

Suggested roles: Super Admin, Admin, Operations Manager, Booking Manager, Content Manager, Support Executive.

## Booking integrity

1. Validate batch is open and seats remain
2. Create a `PENDING_PAYMENT` booking and seat hold inside a transaction
3. Lock the departure row (`SELECT … FOR UPDATE`) and decrement available seats
4. Create a Razorpay order for the payable amount
5. Confirm only after server-side signature or webhook verification
6. On timeout or failure, release seats and mark payment failed or expired
7. Webhooks are idempotent on provider event ID

Redis may cache availability for reads. PostgreSQL remains the source of truth for seats, bookings, and payments.

## Caching

| Key pattern | TTL | Invalidation |
| --- | --- | --- |
| `trip:slug:{slug}` | 5 min | Trip publish/update |
| `trips:list:{hash}` | 2 min | Catalog change |
| `destination:slug:{slug}` | 10 min | Destination update |
| `home:sections` | 2 min | Homepage CMS update |
| `otp:{channel}:{target}` | 5 min | Success or expiry |
| `hold:{bookingId}` | 15 min | Confirm or release |

## Security baseline

Helmet, CORS allowlist, rate limits, Zod validation, Prisma parameterized queries, upload type/size checks, webhook signature checks, audit logs, secrets only in environment variables.

## Observability

Structured JSON logs, request IDs, `/health` and `/ready` endpoints, payment and booking audit trails.

## Environments

- Local: Docker Compose
- Staging: same containers, sandbox Razorpay, test notification drivers
- Production: managed Postgres/Redis or containers, real credentials, backups, GitHub Actions

## What Phase 1 does not include

No application scaffolding, no database migrations, and no UI implementation. Those begin in Phase 2 after this plan is accepted.
