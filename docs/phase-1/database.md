# Database design

PostgreSQL is the system of record. Prisma owns schema and migrations. Redis is never used as the permanent store for bookings or payments.

## Design rules

- UUID primary keys
- `createdAt` / `updatedAt` on every table
- Soft delete or `status` for catalog and users; bookings and payments are never hard-deleted
- Money stored as integer paise
- Indexes on slugs, foreign keys, status, dates, and search filters
- Unique constraints for emails, phones, slugs, coupon codes, and provider payment IDs

## Core entities

### Identity and access

- `User` — customer or staff; email, phone, password hash, verification flags, status
- `Role`, `Permission`, `RolePermission`, `UserRole`
- `RefreshToken` — hashed token, expiry, rotation family, revokedAt
- `TravellerProfile` — saved traveller details for a user

### Catalog

- `Destination` — slug, region, domestic/international, copy, SEO, geo
- `TripCategory`, `TripType`
- `Trip` — slug, destination, duration, difficulty, age group, group size, pickup/drop, publish flags, SEO
- `TripCategoryMap`, `TripTypeMap`
- `TripImage`, `TripVideo`
- `ItineraryDay`, `ItineraryActivity`
- `Inclusion`, `Exclusion`
- `TripFaq`, `TripPolicy`
- `RoomType` — single, double, triple, quad
- `TripPricing` — occupancy, adult/child, taxes, currency
- `DepartureBatch` — dates, pickup, capacity, seatsAvailable, status

### Commerce

- `Coupon`
- `SeatHold` — booking, batch, seats, expiresAt
- `Booking` — user, trip, batch, occupancy, travellers, amounts, coupon, status
- `BookingTraveller`
- `BookingStatusHistory`
- `Payment` — provider order/payment IDs, amount, status, raw webhook id
- `Refund`
- `Invoice`

### Content and growth

- `HomepageSection`, `HomepageBanner`
- `Blog`, `BlogCategory`
- `Faq`
- `Review`, `Testimonial`
- `Wishlist`
- `NewsletterSubscriber`
- `WebsiteContent` — about, policies, contact blocks

### Enquiries and support

- `Enquiry` — custom, contact, corporate; typed payload in columns plus JSON for extras
- `SupportTicket`, `SupportMessage`, `SupportInternalNote`
- `Notification`, `NotificationTemplate`
- `CommunicationLog`

### Platform

- `BusinessSetting`
- `AuditLog`
- `MediaAsset`

## Key relationships

```text
Destination 1──* Trip 1──* DepartureBatch
Trip 1──* ItineraryDay 1──* ItineraryActivity
Trip 1──* TripPricing
Trip 1──* TripImage / TripVideo
User 1──* Booking *──1 DepartureBatch
Booking 1──* BookingTraveller
Booking 1──* Payment
Payment 1──* Refund
User 1──* Review *──1 Trip
User *──* Trip via Wishlist
```

## Booking statuses

`DRAFT` → `PENDING_PAYMENT` → `PARTIALLY_PAID` or `CONFIRMED` → `COMPLETED`

Side paths: `PAYMENT_FAILED`, `EXPIRED`, `CANCELLATION_REQUESTED`, `CANCELLED`, `REFUND_PENDING`, `REFUNDED`

## Departure statuses

`DRAFT`, `OPEN`, `FILLING_FAST`, `SOLD_OUT`, `CLOSED`, `CANCELLED`, `COMPLETED`

## Indexes that matter on day one

- `Trip.slug`, `Destination.slug`, `Blog.slug` unique
- `Trip(status, isFeatured, destinationId)`
- `DepartureBatch(tripId, startDate, status)`
- `Booking(userId, status, createdAt)`
- `Booking(batchId, status)`
- `Payment(providerPaymentId)` unique
- `Payment(providerEventId)` unique where present
- `User.email` unique, `User.phone` unique when present

## Transactions

Required for:

- Seat hold and release
- Payment confirmation
- Cancellation and refund initiation
- Coupon redemption counts

## Seed data

Development seeds will include destinations named in the brief, sample trips, departures, an admin user, and homepage sections. Seed content is not production copy.
