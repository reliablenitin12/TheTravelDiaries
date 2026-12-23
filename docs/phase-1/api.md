# API strategy

Base path: `/api/v1`

All responses use one envelope:

```json
{
  "success": true,
  "data": {},
  "error": null,
  "meta": { "page": 1, "pageSize": 12, "total": 48 }
}
```

Errors use HTTP status codes and a stable `error.code`. Validation failures return `400`. Auth failures return `401`. Permission failures return `403`.

OpenAPI is generated from route schemas and served at `/api/docs` in non-production, and as a protected route in production.

## Auth

| Method | Path | Access |
| --- | --- | --- |
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| POST | `/auth/otp/request` | Public |
| POST | `/auth/otp/verify` | Public |
| POST | `/auth/refresh` | Refresh cookie |
| POST | `/auth/logout` | Authenticated |
| POST | `/auth/forgot-password` | Public |
| POST | `/auth/reset-password` | Public |
| POST | `/auth/verify-email` | Public |
| GET | `/auth/me` | Authenticated |

## Public catalog

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/home` | Published homepage sections |
| GET | `/trips` | Search, filter, sort, paginate |
| GET | `/trips/:slug` | Full trip detail |
| GET | `/trips/:slug/departures` | Open batches |
| GET | `/destinations` | List |
| GET | `/destinations/:slug` | Destination landing payload |
| GET | `/blogs` | List |
| GET | `/blogs/:slug` | Detail |
| GET | `/reviews` | Published reviews |
| GET | `/faqs` | Public FAQs |
| GET | `/content/:key` | Policies and static pages |
| POST | `/enquiries` | Contact, custom, corporate |
| POST | `/newsletter` | Subscribe |

Trip list filters: `q`, `destination`, `category`, `type`, `scope`, `month`, `minPrice`, `maxPrice`, `duration`, `departureCity`, `availability`, `sort`, `page`, `pageSize`.

## Customer

| Method | Path |
| --- | --- |
| GET/PATCH | `/me` |
| GET/POST/PATCH/DELETE | `/me/travellers` |
| GET/POST/DELETE | `/me/wishlist` |
| GET | `/me/bookings` |
| GET | `/me/bookings/:id` |
| GET | `/me/payments` |
| GET | `/me/bookings/:id/invoice` |
| POST | `/me/bookings/:id/cancel` |
| GET/POST | `/me/tickets` |
| GET | `/me/notifications` |

## Booking and payment

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/bookings/quote` | Price breakdown, no seat lock |
| POST | `/bookings` | Create hold + pending booking |
| POST | `/bookings/:id/coupon` | Reprice |
| POST | `/payments/razorpay/order` | Create provider order |
| POST | `/payments/razorpay/verify` | Client callback verification |
| POST | `/webhooks/razorpay` | Source of truth, signature required |

The frontend never marks a booking paid. Confirmation happens only after `/payments/razorpay/verify` or a verified webhook.

## Admin

Admin routes live under `/api/v1/admin` and require staff auth plus permission checks.

Groups:

- `/admin/analytics`
- `/admin/trips`, `/admin/destinations`, `/admin/categories`, `/admin/departures`
- `/admin/bookings`, `/admin/payments`, `/admin/refunds`
- `/admin/customers`
- `/admin/coupons`, `/admin/reviews`, `/admin/blogs`, `/admin/faqs`
- `/admin/homepage`, `/admin/content`
- `/admin/enquiries`, `/admin/newsletter`
- `/admin/tickets`
- `/admin/users`, `/admin/roles`
- `/admin/settings`, `/admin/templates`
- `/admin/uploads`
- `/admin/reports/bookings.csv` and `.xlsx`

List endpoints paginate. Mutations write `AuditLog`.

## Realtime

Socket.IO namespace `/realtime`, authenticated.

Events: `notification.created`, `booking.updated`, `ticket.updated`.

## Idempotency

Payment verification and webhooks key off provider IDs. Booking create accepts an `Idempotency-Key` header so retries do not double-hold seats.
