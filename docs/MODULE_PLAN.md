# MediCare+ — Module Plan

The product is delivered in small, independently verifiable modules. Each
module leaves the repository in a working state and adds one customer-facing
capability.

## Module 1 — Foundation ✅

**Status:** implemented and verified in this repository.

Delivered:

- npm workspaces monorepo: `apps/react-app`, `apps/next-app`,
  `apps/backend`, `packages/shared`.
- Strict TypeScript configuration, ESLint 9 flat config, Prettier, Vitest,
  Supertest.
- MediCare+ design system (canonical token file, synced into both front ends)
  with reduced-motion support, scroll reveals and hover transitions.
- React storefront homepage: announcement bar, header with search and
  navigation, hero, category grid, featured products, "how it works", trust
  and benefits, stats band and footer — responsive from 320px upwards.
- Next.js App Router application using the same tokens and conventions.
- Express 5 API: Zod environment validation, Helmet, configurable CORS,
  development request logger, centralised error handling, not-found middleware,
  `GET /api/health` and `GET /api/health/db`.
- `@medicare/shared` package with constants, API response types, formatting
  helpers and connection-string redaction.
- Documentation: README, PRD, architecture, design system and this plan.

Verified: `npm run lint`, `npm run typecheck`, `npm run test` (28 tests),
`npm run build` (all four workspaces) and live checks of both health
endpoints with and without a MongoDB connection.

## Module 2 — Medicine catalogue

Goal: replace the placeholder catalogue with real MongoDB data.

- Mongoose models: `Category`, `Product`, `Manufacturer` with validators,
  indexes and a seed script.
- API: `GET /api/categories`, `GET /api/products` (category filter, text
  search, pagination, sorting), `GET /api/products/:slug`.
- Storefront: search field wired to the API, category pages, product detail
  page, loading skeletons, empty and error states.
- Next.js parity for the catalogue routes.
- Acceptance: the homepage search returns live products; the catalogue
  endpoint responds in under 200ms with a 10k product seed.

## Module 3 — Accounts and authentication

**Status:** implemented and verified in this repository.

Delivered:

- Express API as the single authentication authority for both front ends:
  registration, login, logout, the current session and the profile.
- `User` and `AuthSession` Mongoose models with validators, a unique email
  index and a TTL index that cleans the sessions up.
- Passwords hashed with bcrypt (cost 12), never stored in plaintext and never
  returned by the API. Passwords longer than the bcrypt limit are refused
  instead of being truncated.
- Server-managed sessions: 32 cryptographically random bytes, only the
  SHA-256 hash stored in MongoDB, the raw token in an HTTP-only cookie.
- CSRF protection with a signed double-submit token on every
  state-changing request.
- Roles `customer`, `pharmacist` and `admin` with the `requireAuth` and
  `requireRole` middleware. A customer receives 403 on the administrative
  routes.
- React: sign-in page, registration page, account page, an authentication
  provider that restores the session on startup, user-aware navigation and
  protected-route handling.
- Next.js: the same pages and the same session strategy, with a server side
  guard on `/account` that asks the API whether the visitor has a session.
- A development-only account script for a pharmacist or an administrator. It
  reads the password from the environment and refuses to run against a
  production database.

Verified: the unit suites of every workspace, the Supertest suites of the
API, the MongoDB integration suite (registration, login, duplicate address,
inactive account, logout, role checks) and a live run of the whole flow
against a local MongoDB.

Not in this module (deliberately): password recovery, email verification,
rate limiting and refresh-token rotation. They need an email and a rate
limiting store and are planned with the remaining account features.

## Module 4 — Prescriptions

- Prescription upload (image + PDF), client-side validation, storage
  abstraction and a pharmacist review queue.
- Prescription statuses: `submitted`, `in_review`, `approved`,
  `rejected` with reasons; customer-facing timeline.
- Acceptance: a customer can upload and track a prescription; only an
  approved prescription can be dispensed.

## Module 5 — Cart and checkout

- Server-side cart, price snapshots, stock validation, coupon engine.
- Address book, delivery slots, checkout summary and order review.
- Cart drawer in both front ends with optimistic updates and error recovery.
- Acceptance: cart persists across sessions and totals always match the
  server calculation.

## Module 6 — Payments and orders

- Payment provider integration with idempotency keys, webhook verification and
  a refund flow.
- Order persistence, order history, invoice generation and email receipts.
- Acceptance: a paid order appears in history and the webhook can be replayed
  without double charging.

## Module 7 — Delivery tracking

- Shipment entity, status timeline, tracking page and notifications
  (email/SMS/push).
- Acceptance: status transitions are audited and surfaced to the customer.

## Module 8 — Admin and pharmacist console

- Inventory management, order fulfilment, prescription queue, pharmacist notes
  and reporting dashboards.
- Acceptance: pharmacists can approve prescriptions and fulfil orders with a
  complete audit trail.

## Cross-cutting work per module

Every module must leave the repository green:

```bash
npm run lint && npm run test && npm run build
```

and update the affected documentation (PRD scope, architecture notes and the
design system when tokens or components change).

## Open items for later modules

| Item                                       | Notes                                                                                                                                                                                                                                          |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Match the reference design exactly         | No MediCare+ reference screenshot or design files were present in this workspace, so the system was created clean and tokenised. When the reference arrives, adjust the token values and component styles instead of rebuilding the structure. |
| Real product imagery                       | Product artwork is inline SVG placeholder art; swap in licensed photography or CDN images without changing the component API.                                                                                                                  |
| Real product and pricing data              | Catalogue, prices and ratings are illustrative placeholders until Module 2.                                                                                                                                                                    |
| Search, cart, auth and order endpoints     | Not implemented in Module 1 — the UI marks these journeys as future functionality.                                                                                                                                                             |
| Deployment and CI pipeline                 | Build, lint, typecheck and test scripts exist; a hosted CI pipeline is not configured yet.                                                                                                                                                     |
| Internationalisation and currency settings | Pricing uses INR/`en-IN` via the shared formatting helpers.                                                                                                                                                                                    |
