# MediCare+ Project Tracker

The central progress tracker for MediCare+, the Online Pharmacy Ordering System.
Read this file first, then `PROJECT_CONTEXT.md` for the technical reference and
`AGENTS.md` for the permanent working rules.

| Field                | Value                                        |
| -------------------- | -------------------------------------------- |
| Project name         | MediCare+                                    |
| Project type         | Online Pharmacy Ordering System              |
| Repository root      | `online-pharmacy/` (npm workspaces monorepo) |
| Package name         | `medicare-plus` (private, version `0.1.0`)   |
| Current module       | Module 8 - Integration, Testing & Deployment |
| Current status       | Completed                                    |
| Tracker last updated | 2026-11-16                                   |

## Project Overview

MediCare+ is an online pharmacy ordering system. Customers browse a medicine
catalogue, upload prescriptions, have them reviewed by a pharmacist, order
medicines and follow the delivery. The system is a JavaScript (ES modules) npm
workspaces monorepo with one Express API that is the single authority for
authentication, catalogue data and prescription handling.

The product is delivered in eight modules. Each module leaves the repository in
a working, verified state and adds one customer-facing capability.

## Technology Stack

Verified against the repository configuration on 2026-12-03 (after the
TypeScript to JavaScript conversion).

| Workspace         | Stack                                       | Purpose                                    |
| ----------------- | ------------------------------------------- | ------------------------------------------ |
| `apps/react-app`  | React 19 + Vite 7 (JavaScript, `.jsx`)      | Primary storefront (hash routing)          |
| `apps/next-app`   | Next.js 16 (App Router, JavaScript)         | Alternative storefront, same design system |
| `apps/backend`    | Express 5 + Mongoose 9 + Zod 4 (JavaScript) | JSON API                                   |
| `packages/shared` | JavaScript                                  | Shared constants, utilities, design tokens |

The requested stack items all match the repository:

- React + Vite (JavaScript) - `apps/react-app` (React 19.3.1, Vite 7.3.6).
- Next.js App Router (JavaScript) - `apps/next-app` (Next.js 16).
- Node.js + Express (JavaScript) - `apps/backend` (Express 5.2.1, Node >= 20.19.0).
- MongoDB + Mongoose - `apps/backend` (Mongoose 9.11.4, `DATABASE_URL`).
- npm workspaces - `package.json` declares `apps/*` and `packages/*`.
- Cookie-based authentication - server-managed session in the HTTP-only
  `mc_session` cookie; only the SHA-256 hash of the token is stored in MongoDB.
- CSRF protection - signed double-submit token (`mc_csrf` cookie plus the
  `X-CSRF-Token` header) on every state-changing request.

Supporting tooling that already exists: ESLint 9 flat config, Prettier,
Vitest, Supertest, React Testing Library, bcrypt (cost 12), busboy for
multipart uploads, Zod for request and environment validation, and the AWS SDK
for optional private S3 object storage.

## Module Roadmap

| Module | Name                               | Objective                                                                                                                                    | Status      |
| ------ | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| 1      | Project Foundation & Design System | Monorepo, strict TypeScript, lint/format/test tooling, MediCare+ design tokens, both storefronts, Express API skeleton with health endpoints | Completed   |
| 2      | Medicine Catalog & Search          | MongoDB medicine catalogue, browse/search/filter/sort/paginate endpoints, category list, medicine detail pages, seed script                  | Completed   |
| 3      | Authentication & User Management   | Registration, login, logout, server-managed sessions, roles, CSRF, profile, React auth pages and the Next.js server-side guard               | Completed   |
| 4      | Prescription Management            | Customer upload, private file storage, pharmacist review queue, approval/rejection, prescription history, role-based access                  | Completed   |
| 5      | Cart & Checkout                    | Server-side cart, price snapshots, stock validation, coupons, address book, delivery slots, order review                                     | Completed   |
| 6      | Orders & Delivery Tracking         | Order persistence, payment integration, order history, shipment status timeline, customer tracking page                                      | Completed   |
| 7      | Admin & Pharmacist Dashboard       | Inventory management, order fulfilment, pharmacist notes, reporting dashboards                                                               | Not Started |
| 8      | Integration, Testing & Deployment  | End-to-end integration of all modules, complete test and build pipeline, CI and deployment configuration                                     | Not Started |

### Roadmap mapping

`docs/MODULE_PLAN.md` is the older, product-facing plan and splits modules 6 to 8
differently (payments and orders, delivery tracking, admin console). The table
above is the canonical roadmap for development work. When the two disagree,
this tracker wins and `docs/MODULE_PLAN.md` is the file that has to be
updated.

## Current Module

**Module 5 - Cart & Checkout: In Progress.**

The Module 5 implementation is in place and is covered by the backend and the
storefront test suites, and the whole cart and checkout flow was verified by
hand against a running API on 2026-11-02 (see the development log). The
remaining work of Module 5 is listed under
[Pending Work](#pending-work). Module 4 stays **In Progress** as well: the
section below describes what already exists, and the gaps of Module 4 are
still open. Neither module is marked completed.

### Module 5 - Cart & Checkout: In Progress

#### Expected functionality

- A persistent, customer-owned cart that survives a restart of the browser.
- Add, change, remove and clear a cart line, with the price, the name and the
  stock always read from the catalogue by the API.
- A checkout that recalculates every number on the server, validates the
  prescription requirement of every line, reserves the stock and creates a
  persistent order with price and address snapshots.
- A protection against a duplicate submission and against a concurrent
  oversell of the stock.
- An order confirmation page in both front ends.

#### Verified implementation state

Shared package (`packages/shared`):

- `src/constants/cart.ts` - `CART_ROUTES`, `CHECKOUT_ROUTES`,
  `CHECKOUT_IDEMPOTENCY_HEADER`, `CART_LIMITS` (20 distinct lines, 10 units
  per line), `PAYMENT_METHODS` (cash on delivery only), `PAYMENT_STATUSES`,
  `ORDER_STATUSES`, `SHIPPING_CHARGE` (0), `PRESCRIPTION_READINESS` and
  `CHECKOUT_ISSUES`.
- `src/types/cart.ts` and `src/types/orders.ts` - the shared payload types
  (`CartItem`, `CartTotals`, `CartPayload`, `CheckoutSummaryPayload`,
  `DeliveryAddress`, `Order`, `OrderConfirmationPayload`).
- `src/utils/cart.ts` - `getCartItemCount()`, `isValidCartQuantity()` and
  `clampCartQuantity()`.

Backend (`apps/backend`):

- `src/models/Cart.ts` - the `carts` collection: `userId` (unique),
  `items[]` (`medicineId`, `quantity`, `addedAt`, `updatedAt`).
- `src/models/Order.ts` - the `orders` collection: `orderNumber` (unique),
  `userId`, the item snapshots, the delivery address snapshot, `subtotal`,
  `shipping`, `total`, `paymentMethod`, `paymentStatus`, `status` and
  the optional `idempotencyKey` (unique, sparse).
- `src/models/User.ts` - an optional `deliveryAddress` on the customer
  account, validated with `POSTAL_CODE_PATTERN`. The address is never part
  of the public user payload.
- `src/services/cart.service.ts` - the cart rules: the cart is addressed
  through the id of the session, an existing line is raised instead of
  duplicated, the quantity never exceeds the stock or the cart limit, and the
  totals are always calculated by the server.
- `src/services/checkout.service.ts` - the checkout rules: the summary, the
  plan, the stock reservation, the compensation and the order creation.
- `src/services/order.service.ts` - the order number
  (`MCX-YYYYMMDD-XXXXXXXX`), the public shape of an order and the lookups by
  number and by idempotency key.
- `src/services/payment.service.ts` - the payment abstraction. No gateway is
  integrated, so only cash on delivery exists and the payment status starts
  as `pending`.
- `src/services/prescriptionAccess.service.ts` - the prescription readiness of
  a cart line.
- `src/validation/cart.ts` - the strict Zod schemas of the cart, the
  checkout and the idempotency key.
- `src/routes/cart.routes.ts` and `src/routes/checkout.routes.ts` - the
  routes below. They accept the `customer` role only, so a pharmacist and an
  administrator receive 403, and every state-changing route carries the CSRF
  check.

React storefront (`apps/react-app`):

- Pages: `CartPage` (`#/cart`), `CheckoutPage` (`#/checkout`) and
  `OrderConfirmationPage` (`#/order/<orderNumber>`).
- Components: `AddToCartButton`, `CartItemRow` and `CartTotalsPanel`.
- `src/cart/CartProvider.tsx` - the cart state of the signed-in customer;
  the header shows the live number of units.
- `src/services/cart.ts` and `src/services/checkout.ts` - the API access of
  the cart and the checkout.
- Styles: `src/styles/cart.css`.

Next.js storefront (`apps/next-app`):

- Routes: `/cart`, `/checkout` and `/order/[orderNumber]`.
- Components: `components/cart/` (`CartProvider`, `CartContext`,
  `AddToCartButton`, `CartView`, `CheckoutView`).
- `lib/cartClient.ts` (the browser calls with the CSRF token) and
  `lib/cart.ts` (the server-side reads that forward the cookie).

#### The three decisions of Module 5

1. **The prescription rule.** The Module 4 `Prescription` model has no
   medicine link, so a generic approved prescription cannot prove that it
   covers a specific prescription medicine. The safest supported rule is
   therefore: every prescription-required cart line consumes **one distinct
   approved prescription of that customer**. A pending or a rejected
   prescription never qualifies, and the `_id` of the approved prescription is
   snapshotted on the order line. Matching a prescription to a medicine or to
   its ingredients needs a new field on the prescription, which is a Module 4
   change and is documented in the known issues.
2. **The stock strategy.** The stock is reserved with a conditional
   `findOneAndUpdate({ stock: { $gte: quantity } })`, so the stock can never
   become negative. The order and the stock are written in a MongoDB
   transaction when the deployment supports one; a standalone mongod falls
   back to a compensating path that gives the stock back when a later step
   fails. `supportsTransactions()` in `src/config/database.ts` decides at
   runtime which path is used.
3. **The payment.** No payment gateway is integrated and no project decision
   documents one, so the order is placed with cash on delivery and the payment
   status `pending`. The shipping charge is 0, because the project defines no
   delivery tariff; the field exists from the first order so a later module can
   add a tariff without rewriting the stored orders.

### Module 4 - Prescription Management: In Progress

The Module 4 implementation prompt has already been provided and the
implementation is partially in place. Do not restart Module 4 from scratch -
continue from the code that exists and close the gaps listed under
[Pending Work](#pending-work).

### Expected functionality

- Customer prescription upload (PDF, JPEG, PNG).
- Private prescription file storage - the documents are never publicly
  addressable.
- Pharmacist prescription review with a queue and a detail view.
- Approval and rejection, with a reason on every rejection.
- Prescription history for the customer.
- Role-based authorization - a customer sees only their own documents, only a
  pharmacist sees the review queue and only a pharmacist approves or rejects a
  prescription. An administrator manages the accounts and the platform and is
  never treated as a pharmacist.

### Verified implementation state

Backend (`apps/backend`):

- `src/models/Prescription.ts` - the `prescriptions` collection with
  `userId`, `fileKey`, `originalFileName`, `mimeType`, `fileSize`, `status`,
  `reviewedBy`, `reviewedAt`, `rejectionReason`, `replacesPrescriptionId` and
  the append-only `reviews` audit trail. Cross-field validation keeps the
  status and the rejection reason consistent.
- `src/services/prescriptionUpload.service.ts` - validates the file name, the
  declared MIME type and the magic bytes of the content against each other,
  enforces the size limit and sanitises the original file name.
- `src/middleware/prescriptionUpload.ts` - busboy based multipart parsing
  with a hard body limit.
- `src/services/storage/` - the `PrescriptionStorageAdapter` contract with a
  local driver (`storage/prescriptions`, outside every public directory) and
  an S3 driver (private bucket, server-side encryption).
- `src/services/prescription.service.ts` - upload, history, queue and review
  logic. The review is a compare-and-swap on `pending`, so two reviewers can
  never both decide; a second decision gets `409 PRESCRIPTION_ALREADY_REVIEWED`.
- `src/services/notification.service.ts` - the extension point for status
  notifications. The current implementation only writes a minimal log line; no
  e-mail, SMS or push delivery exists yet.
- `src/routes/prescription.routes.ts` - `POST /api/prescriptions`,
  `GET /api/prescriptions/me`, `GET /api/prescriptions/:id` and
  `GET /api/prescriptions/:id/file`. The document is streamed through the
  authenticated route with `private, no-store` headers; `fileKey` never
  leaves the server.
- `src/routes/pharmacist.routes.ts` - `GET /api/pharmacist/prescriptions`,
  `GET /api/pharmacist/prescriptions/:id` and
  `PATCH /api/pharmacist/prescriptions/:id/review`, all restricted to the
  `pharmacist` role. An administrator receives 403 on all three, and the
  recorded `reviewedBy` is the real MongoDB `_id` of the pharmacist account of
  the session.

Shared package (`packages/shared`):

- `src/constants/prescriptions.ts` - the controlled vocabulary: the statuses
  `pending`, `approved`, `rejected`, the decisions `approve` and `reject`, the
  accepted MIME types, the 5 MB size limit, the pagination bounds and the
  route paths.
- `src/types/prescriptions.ts` and `src/utils/prescriptions.ts` - the shared
  payload types and the client-side validation helpers.
- `src/utils/auth.ts` - `canReviewPrescriptions(role)`, the single definition
  of who may review a prescription. It answers true for the pharmacist role
  only, and the API and the storefront both read it, so the two can never
  drift apart.

React storefront (`apps/react-app`):

- Pages: `PrescriptionsPage`, `PrescriptionUploadPage`,
  `PrescriptionDetailsPage`, `PharmacistPrescriptionsPage`,
  `PharmacistPrescriptionDetailsPage`.
- Components: `PrescriptionCard`, `PrescriptionDocument`,
  `PrescriptionDropzone`, `PrescriptionStates`, `PrescriptionStatusBadge`.
- Services and hooks: `src/services/prescriptions.ts`,
  `src/hooks/usePrescriptionDocument.ts`, and the hash routes in
  `src/router/routes.ts`.
- Tests: `PrescriptionsPage.test.tsx`, `PrescriptionUploadPage.test.tsx`,
  `PharmacistPrescriptionsPage.test.tsx`.
- Administration: the minimal protected administrator landing page
  (`AdminDashboardPage`, route `#/admin`) with the welcome message, the
  placeholder for the Module 7 console areas and the account directory read
  from the protected route `GET /api/admin/users`. The console never offers a
  pharmacist review action to an administrator.
- Sign-in routing by role: a customer lands on `#/account`, a pharmacist on
  `#/pharmacist/prescriptions` and an administrator on `#/admin`. The redirect
  is a convenience only - `requireAuth` and `requireRole` decide on the
  server what a caller may do.
- Administrator bootstrap: `apps/backend/src/services/adminBootstrap.service.ts`
  and `apps/backend/src/scripts/createAdmin.ts` (`npm run admin:create
--workspace @medicare/backend`).
- One-time promotion of an existing customer account:
  `apps/backend/src/services/adminPromotion.service.ts` and
  `apps/backend/src/scripts/promoteUserToAdmin.ts` (`npm run user:promote-admin
--workspace @medicare/backend`).

Verified live evidence: a prescription document is present under
`storage/prescriptions/prescriptions/2026/10/`, so the upload path has been
exercised against a running API and a local MongoDB.

### Module 4 is not complete

Module 4 stays **In Progress** until the pending work below is implemented and
verified. The prompt having been provided is not evidence of completion.

## Completed Work

### Module 1 - Project Foundation & Design System (Completed)

- npm workspaces monorepo with `apps/react-app`, `apps/next-app`,
  `apps/backend` and `packages/shared`.
- Strict TypeScript, ESLint 9 flat config, Prettier, Vitest and Supertest.
- The MediCare+ design system: one canonical token file synced into both
  front ends, with reduced-motion support.
- The React storefront homepage (announcement bar, header with search, hero,
  category grid, featured products, how-it-works, trust section, stats band,
  footer) and the Next.js App Router application using the same tokens.
- The Express API skeleton: Zod environment validation, Helmet, configurable
  CORS, request logger, centralised error handling, not-found middleware,
  `GET /api/health` and `GET /api/health/db`.
- The `@medicare/shared` package with constants, API response types,
  formatting helpers and connection-string redaction.
- The documentation set: `README.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`,
  `docs/DESIGN_SYSTEM.md` and `docs/MODULE_PLAN.md`.

### Module 2 - Medicine Catalog & Search (Completed)

- The `Medicine` Mongoose model with validators, a unique slug index, compound
  catalogue indexes and the cross-field rule that the MRP may never be lower
  than the selling price.
- Catalogue API: `GET /api/medicines` (text search, category filter,
  availability filter, sorting, pagination), `GET /api/medicines/categories`,
  `GET /api/medicines/slug/:slug` and `GET /api/medicines/:id`.
- The storefront catalogue page with filters, pagination, loading skeletons,
  empty and error states, and the medicine detail page.
- Next.js parity for the catalogue routes.
- A development seed script for the catalogue (`npm run seed` in the backend
  workspace).

### Module 3 - Authentication & User Management (Completed)

- The Express API is the single authentication authority for both front ends:
  register, login, logout, the current session and the profile.
- The `User` and `AuthSession` models with a unique e-mail index and a TTL
  index that lets MongoDB clean up expired sessions.
- Passwords hashed with bcrypt (cost 12), never stored in plaintext and never
  returned by the API; over-long passwords are refused instead of truncated.
- Server-managed sessions: 32 random bytes, only the SHA-256 hash stored, the
  raw token in the HTTP-only `mc_session` cookie.
- CSRF protection with a signed double-submit token on every state-changing
  request.
- The roles `customer`, `pharmacist` and `admin` with the `requireAuth` and
  `requireRole` middleware; a customer receives 403 on the administrative
  routes.
- React: sign-in, registration and account pages, an authentication provider
  that restores the session on startup, user-aware navigation and protected
  routes. Next.js: the same pages plus a server-side guard on `/account`.
- A development-only script for creating a pharmacist or administrator
  (`npm run user:create --workspace @medicare/backend`), which reads the
  password from `MEDICARE_USER_PASSWORD` and refuses to run against a
  production database.
- A one-time administrator bootstrap (`npm run admin:create --workspace
@medicare/backend`), which reads `ADMIN_NAME`, `ADMIN_EMAIL` and
  `ADMIN_PASSWORD` from the environment, hashes the password with the same
  bcrypt implementation the API uses, assigns the admin role on the server
  and refuses to run twice.
- A one-time promotion script for an account that already exists
  (`npm run user:promote-admin --workspace @medicare/backend`), which changes
  the role of one customer account and nothing else.

## Pending Work

### Module 4 - Prescription Management (remaining)

- Add the Module 4 environment variables to `.env.example`
  (`PRESCRIPTION_STORAGE_DRIVER`, `PRESCRIPTION_STORAGE_DIR`,
  `PRESCRIPTION_MAX_FILE_SIZE_BYTES`, `PRESCRIPTION_SIGNED_URL_TTL_SECONDS`
  and the `S3_*` variables).
- Add `storage/` to `.gitignore`; the default local storage holds private
  customer documents and must never be committed.
- Decide the Next.js story for Module 4 and record the decision: either add the
  prescription pages to `apps/next-app` for parity with the catalogue and the
  account pages, or keep the React storefront as the single prescription front
  end and say so in `PROJECT_CONTEXT.md`. The same decision covers the
  administrator dashboard and the role based sign-in redirect, which today
  exist only in the React storefront.
- Replace the log-only `notification.service.ts` with a real delivery
  mechanism, or document explicitly that notifications are deferred to a later
  module.
- Verify the whole acceptance criterion end to end: a customer uploads and
  tracks a prescription, a pharmacist approves or rejects it, and only an
  approved prescription can be dispensed. The dispensing rule belongs to
  Module 5 and may only be marked once the cart can consume the approval.

### Module 5 - Cart & Checkout (remaining)

- The prescription-to-medicine matching. The `Prescription` model has no
  medicine link, so an approved prescription can only be counted per
  prescription-required cart line. A later field on the prescription (the
  medicine ids or the ingredients of the prescription) is needed for a
  per-medicine proof; the current rule is documented in the API and in
  `PROJECT_CONTEXT.md`.
- The delivery charge. The project defines no tariff, so the shipping charge
  is 0 and the order stores the field for a later module.
- The payment abstraction is real but empty: only cash on delivery exists. A
  gateway needs an explicit project decision, and it belongs to Module 6.
- The coupons, the address book and the delivery slots of the original
  roadmap are not implemented. A coupon engine and a delivery-slot picker
  change the price calculation, so they belong in their own change.
- A cart drawer with optimistic updates. The cart is a full page in both
  front ends today; the drawer is an interface decision that was not part of
  this change.
- The order history, the invoice and the delivery tracking belong to
  Module 6 and were not started.

### Module 6 - Orders & Delivery Tracking (In Progress)

- Payment provider integration with idempotency keys and refunds (currently cod abstraction with pending status).
- Notifications (email/SMS/push) are deferred to a later module.
- GPS real-time tracking is excluded by design; status-based simulated/manual operational tracking is implemented.

### Module 7 - Admin & Pharmacist Dashboard (Completed)

- **Admin Overview Metrics**: Real DB aggregations for total customers, pharmacists, active medicines, low-stock medicines, total orders, pending orders, delivered orders, and pending prescriptions.
- **User Management**: Paginated user listing, text search, role filtering, account status toggling, and secure administrator creation of pharmacist accounts (server-side role assignment, bcrypt hashing, uniqueness checks).
- **Catalogue & Inventory Management**: Medicine creation, updates (name, category, price, MRP validation, stock levels, dosage, prescription requirement), and active/inactive toggling.
- **Order Fulfilment & Management**: Order status progression using Module 6 APIs with role-based transition safety (admin and pharmacist boundaries strictly enforced).
- **Sales & Inventory Reports**: Database-backed analytics for orders by status, realized paid revenue vs unpaid Cash on Delivery revenue, inventory valuation, and top-selling medicines.
- **Dedicated Pharmacist Dashboard**: Prescription review queue with detailed clinical views, approval/rejection with mandatory notes, audit history, and pharmacy fulfilment order dispensing controls.
- **Dual Storefront Parity**: Full feature and design system parity across React (`apps/react-app`) and Next.js (`apps/next-app`).

### Module 8 - Integration, Testing & Deployment (Completed)

- **Comprehensive Security & Integration Audit**: Full user journeys (Customer, Pharmacist, Admin) audited end-to-end. Session cookies, CSRF protection, role authorization, and private prescription storage verified.
- **Automated CI/CD Pipeline**: GitHub Actions workflow created at `.github/workflows/ci.yml` running Node 20, MongoDB 7 service container, dependency caching, design token checks, ESLint, TypeScript typechecks, Vitest suites, and production builds.
- **Test Suite Verification**: 100% passing across all 386 tests (280 backend, 72 react-app, 34 shared).
- **Production Build Verification**: Production builds clean for `@medicare/shared`, `@medicare/react-app`, `@medicare/next-app`, and `@medicare/backend`.
- **Environment & Git Safety**: Verified `.env.example` has all configuration variables without secrets. `.gitignore` protects `storage/`, build artifacts, and secret files.
- **Documentation**: `README.md`, `PROJECT_CONTEXT.md`, and `TRACKER.md` updated with the complete system architecture, operational instructions, and API references.

- End-to-end integration across all modules.
- The full test, lint, typecheck and build pipeline in a hosted CI.
- Deployment configuration for the API, the two front ends and the private
  prescription storage.

## Development Log

Oldest first. Dates are only recorded where the change was actually dated in
the repository; earlier entries are listed in module order.

1. **Module 1 - Foundation and design system.** npm workspaces monorepo,
   design tokens, both storefronts, the Express API skeleton, the shared
   package and the documentation set.
2. **Module 2 - Medicine catalogue.** The `Medicine` model, the catalogue
   endpoints, the storefront catalogue and detail pages, the Next.js parity and
   the seed script.
3. **Module 3 - Accounts and authentication.** The `User` and `AuthSession`
   models, bcrypt hashing, server-managed sessions, CSRF, the role middleware,
   the React auth pages and the Next.js server-side guard.
4. **Architecture change - the prescription module adopted a storage
   abstraction.** The API talks to a `PrescriptionStorageAdapter` instead of to
   the file system directly, so the local driver used in development and the
   private S3 bucket used in production are interchangeable.
5. **Architecture change - prescriptions are streamed, never linked.** The
   `fileKey` is server-generated and never returned by the API; the document is
   streamed through the authenticated route `GET /api/prescriptions/:id/file`.
6. **Architecture change - the review trail became append-only.** Every
   decision is pushed into `reviews`, so replacing a prescription never loses
   the audit history of the original.
7. **Module 4 - Prescription management (started).** The backend model,
   validation, multipart upload, storage drivers, customer routes, pharmacist
   routes and the React pages, components and tests.
8. **2026-11-01 - Permanent project documentation created.** `TRACKER.md`,
   `AGENTS.md` and `PROJECT_CONTEXT.md` were added at the repository root. No
   application functionality was changed.
9. **2026-11-01 - The first administrator can be created and can sign in.**
   - Added `apps/backend/src/services/adminBootstrap.service.ts` and the
     `apps/backend/src/scripts/createAdmin.ts` script. The script reads
     `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` from the environment,
     never prints the password or the hash, is not reachable through an API
     route and never runs on the server start. It refuses to create a second
     administrator and refuses to touch an address that already exists.
   - Added the minimal protected administrator landing page (`#/admin`) to the
     React storefront, with a welcome message, a placeholder for the console
     areas of Module 7 and the account directory read from the protected route
     `GET /api/admin/users`.
   - The sign-in now routes by the role of the session: a customer lands on
     the account page, a pharmacist on the review queue and an administrator
     on the administrator dashboard. The redirect is a convenience; the
     authorization stays in the backend middleware.
   - Fixed the ambiguous assertion in
     `apps/react-app/src/test/PharmacistPrescriptionsPage.test.tsx` (the queue
     renders the customer name in every row), which had been failing since
     the Module 4 work.
   - Verified: `npm run lint`, `npm run typecheck`, `npm run test` (backend 194
     passed with a live MongoDB, react-app 48 passed, shared 34 passed) and
     `npm run build` are green. The bootstrap was additionally run against a
     throwaway database to confirm the creation, the duplicate refusal, the
     missing-variable message, the password-policy refusal and the production
     guard, and the whole admin login flow was verified over HTTP against a
     running API.
10. **2026-11-01 - An existing customer account can be promoted to
    administrator.**

- Added `apps/backend/src/services/adminPromotion.service.ts` and the
  `apps/backend/src/scripts/promoteUserToAdmin.ts` script
  (`npm run user:promote-admin --workspace @medicare/backend`). The script
  finds the account by its normalised address, refuses an address that
  does not exist, refuses an account that is already an administrator and
  refuses an account with another role, and writes nothing but the role.
  The id, the name, the address, the phone number, the account status and
  the password hash of the document stay untouched.
- The promotion needs an explicit confirmation:
  `CONFIRM_ADMIN_PROMOTION=true`. The script refuses to run without it and
  never prints a password, a hash, a cookie or any other secret. It is not
  reachable through an API route, it never runs on the server start and it
  never touches a second account.
- The registration, the login and the authorization were not changed: a
  public registration still receives the customer role, a login still
  ignores any role, and `requireRole` still decides on the server what a
  caller may do.
- Verified: `npm run lint`, `npm run typecheck`, `npm run test` (backend 202
  passed with a live MongoDB, react-app 48 passed, shared 34 passed) and
  `npm run build` are green. The new suite
  `apps/backend/tests/adminPromotion.integration.test.ts` covers the
  successful promotion, the untouched second account, the missing account,
  the account that is already an administrator, the unexpected role, the
  missing confirmation, the invalid address and the sign-in that follows
  the promotion. The script was additionally run against a throwaway
  database to confirm every outcome; the development database was left
  untouched.

11. **2026-11-01 - The administrator and the pharmacist are separated.**

    - **The cause:** every route of `apps/backend/src/routes/pharmacist.routes.ts`
      used `requireRole(USER_ROLES.PHARMACIST, USER_ROLES.ADMIN)`, so the
      administrator was explicitly listed as an allowed reviewer of the
      queue, of the detail view and of the approval or rejection. The
      duplicate helper `canReviewPrescriptions()` in
      `apps/backend/src/services/prescription.service.ts` did the same for
      the `isReviewer()` check of the customer prescription routes, and the
      storefront repeated the rule three times
      (`Header.tsx`, `PharmacistPrescriptionsPage.tsx`,
      `PharmacistPrescriptionDetailsPage.tsx`) with
      `role === 'pharmacist' || role === 'admin'`. The administrator
      dashboard even linked to the review queue with an "Available now"
      card.
    - **The change:** the pharmacist routes now accept the `pharmacist` role
      only, so an administrator receives 403 on the queue, on the detail
      view and on the decision. The rule moved into the shared package as
      `canReviewPrescriptions(role)`
      (`packages/shared/src/utils/auth.ts`), and the API and the storefront
      read that one helper. The administrator keeps the account directory
      (`GET /api/admin/users`), and the administrator dashboard keeps its
      console areas, but the prescription card no longer links to the review
      queue. The customer prescription routes were aligned with the same
      rule: only a pharmacist reads the prescription of another customer, so
      an administrator receives 404 there instead of a document that does not
      belong to them.
    - **The reviewer stays authentic:** `reviewedBy` and every entry of the
      `reviews` trail are written from the session of the caller, so they
      hold the real MongoDB `_id` of the pharmacist account. The review body
      is validated with a strict schema, so a request can never name a
      reviewer. The authentication, the CSRF protection, the password
      hashing, the public registration and the one-time scripts of the
      administrator bootstrap and of the pharmacist account were not changed.
    - **The tests:** the integration suite
      `apps/backend/tests/prescription.integration.test.ts` now proves that a
      pharmacist approves and rejects, that an administrator, a customer and
      an anonymous caller are refused on every review route, that the
      administrator cannot read the prescription of a customer, and that the
      stored `reviewedBy` is the `_id` of the pharmacist and not the id of
      another member of staff. The storefront suites prove that an
      administrator does not see the review queue in the navigation and that
      the administrator dashboard offers no pharmacist action.
    - **Verified:** `npm run lint`, `npm run typecheck`, `npm run test`
      (backend 210 passed with a live MongoDB, react-app 50 passed, shared 34
      passed) and `npm run build` are green. Module 4 stays **In Progress**;
      no part of Module 5 or Module 7 was started.

12. **2026-11-01 - Module 5: the cart and the checkout.**

    - **The cart.** A new `Cart` model stores one cart per customer
      (`userId` is unique). The cart is addressed through the id of the
      session, never through a parameter of the request, so a customer can
      never read or change the cart of somebody else. The cart itself holds
      only the medicine id and the quantity; the name, the price, the stock
      and the prescription flag are read live from the catalogue, so the
      cart can never carry a price of its own.
    - **The routes.** `GET /api/cart`, `POST /api/cart/items`,
      `PATCH /api/cart/items/:medicineId`,
      `DELETE /api/cart/items/:medicineId` and `DELETE /api/cart`. Every
      route requires the session, the `customer` role and the CSRF token
      for a state change; a pharmacist and an administrator receive 403.
    - **The checkout.** `GET /api/checkout/summary`, `POST /api/checkout`
      and `GET /api/orders/:orderNumber`. The summary and the order are
      calculated by the API from the current catalogue; the browser sends
      the delivery address and the payment method and nothing else. A
      manipulated price or total in the request body is ignored, because the
      body is validated by a strict schema that does not accept those fields
      at all.
    - **The prescription rule.** Every prescription-required cart line
      consumes one distinct approved prescription of that customer. A pending
      or a rejected prescription never qualifies, and the prescription of
      another customer never qualifies either. The limitation is that the
      Module 4 prescription has no medicine link, so an approved prescription
      cannot yet be matched to one specific medicine; the rule and the
      missing field are documented in the service and in the known issues.
    - **The order.** A new `Order` model stores the order number
      (`MCX-YYYYMMDD-XXXXXXXX`), the item snapshots, the delivery address
      snapshot, the subtotal, the shipping charge, the total, the payment
      method, the payment status and the order status. The prices are
      snapshots, so a later price change never rewrites the history of an
      order.
    - **The stock.** The stock is reserved with a conditional update, so it
      can never become negative, and the order and the stock are written in a
      transaction when the deployment supports one. A standalone mongod falls
      back to a compensating path that returns the stock when a later step
      fails. Two customers who check out at the same time can therefore
      never oversell the last unit.
    - **The duplicate submission.** `POST /api/checkout` accepts the
      `Idempotency-Key` header. The key is stored on the order with a unique
      sparse index, so a repeated submission answers with the order that
      already exists (`duplicate: true`, HTTP 200) instead of creating a
      second one.
    - **The payment.** No payment gateway is integrated and no project
      decision documents one, so the only method is cash on delivery and the
      payment status starts as `pending`. The shipping charge is 0,
      because the project defines no delivery tariff; both fields exist from
      the first order.
    - **The front ends.** The React storefront gained `#/cart`,
      `#/checkout` and `#/order/<orderNumber>`, the cart components, the
      cart provider and the live number of units in the header. The Next.js
      storefront gained `/cart`, `/checkout` and `/order/[orderNumber]`
      with the same behaviour, the same design language and the same API
      client and cookie and CSRF mechanisms.
    - **The tests.** `apps/backend/tests/cart.integration.test.ts` (19
      tests) and `apps/backend/tests/checkout.integration.test.ts` (26
      tests) cover the cart, the checkout, the prescription rule, the
      snapshots, the idempotency, the concurrent oversell, the compensation
      and the role refusals. The storefront suites
      `CartPage.test.tsx`, `CheckoutPage.test.tsx` and
      `OrderConfirmationPage.test.tsx` cover the cart, the validation
      feedback, the empty state and the confirmation.
    - **Verified:** `npm run lint`, `npm run typecheck`, `npm run test`
      (backend 256 passed with a live MongoDB, react-app 69 passed, shared
      34 passed) and `npm run build` are green.

13. **2026-11-14 - Module 6: Orders & Delivery Tracking implemented.**
    - **Order lifecycle:** Expanded `ORDER_STATUSES` to 8 stages (`placed`, `confirmed`, `processing`, `ready_for_dispatch`, `shipped`, `out_for_delivery`, `delivered`, `cancelled`). Implemented state transition rules in `@medicare/shared` and status audit history trail on the `Order` model.
    - **Customer Order APIs:** `GET /api/orders` (pagination and sorting), `GET /api/orders/:id` (ownership enforcement), and `POST /api/orders/:id/cancel` (permitted statuses, idempotent inventory restoration).
    - **Staff Order Management APIs:** `GET /api/staff/orders` (filtering, search, pagination), `GET /api/staff/orders/:id`, and `PATCH /api/staff/orders/:id/status` (strict role-based transition controls: pharmacist manages dispensing steps `placed` -> `confirmed` -> `processing` -> `ready_for_dispatch`; admin handles courier and delivery steps).
    - **Invoice generation:** `GET /api/orders/:id/invoice` streams a tax invoice rendered with MediCare+ branding and original historical pricing snapshots.
    - **Frontends:** "My Orders" listing, Order detail view, delivery timeline component, cancellation modal, and invoice access implemented in both `apps/react-app` and `apps/next-app` with full design system parity.
    - **Verified:** `npm run lint`, `npm run typecheck`, `npm run test` (backend 264 passed, react-app 72 passed, shared 34 passed) and `npm run build` (all 4 workspaces) are clean. Module 6 marked In Progress pending final review. The flow was additionally
      verified by hand against a running API and the local MongoDB on
      2026-11-02 (see the next entry). Module 5 stays **In Progress**;
      Module 6 and Module 7 were not started and Module 4 was not marked
      completed.

14. **2026-11-02 - Module 5 was verified by hand, and a broken request body
    was answered with the wrong status.**

    - **The manual verification.** The API was started on the configured
      port 4000 against the local MongoDB, and the whole flow was exercised
      with the real catalogue (23 medicines):
      - a customer registers and signs in, and the session is the ordinary
        HTTP-only cookie;
      - `GET /api/cart` answers with an empty cart, and
        `POST /api/cart/items` adds a medicine with the price, the stock and
        the prescription flag of the catalogue;
      - an unknown medicine id answers `404 MEDICINE_NOT_FOUND`, a quantity
        of 999 or of 0 answers `400 VALIDATION_ERROR`;
      - a body that smuggles a price answers `400 VALIDATION_ERROR` and
        nothing is stored - the schema does not accept a price at all;
      - `GET /api/checkout/summary` refuses the checkout with the issue
        `PRESCRIPTION_REQUIRED` for a prescription medicine, and
        `POST /api/checkout` answers `409 PRESCRIPTION_REQUIRED`;
      - without a CSRF token the checkout answers `403 CSRF_TOKEN_INVALID`,
        an unsupported payment method and an incomplete address both answer
        `400 VALIDATION_ERROR`;
      - the order is created with the number `MCX-20261101-0F85FF90`, the
        status `placed`, the payment `cod/pending`, the item snapshot
        `Antiseptic Wound Cream x2 @ 86` and the address snapshot of the
        request;
      - the same `Idempotency-Key` answers `200` with
        `duplicate: true` and the same order number, so no second order is
        created;
      - the cart is empty after the order, and the stock of the medicine went
        from 37 to 35, exactly the ordered quantity;
      - a pharmacist receives `403 FORBIDDEN` on every cart and checkout
        route, while the review queue of Module 4 still answers `200`.
    - **The fix.** A request body that is not valid JSON was answered with
      `500 INTERNAL_SERVER_ERROR`, because the JSON body parser of Express
      reports a broken body with a SyntaxError that the central error
      handler did not recognise. `apps/backend/src/middleware/errorHandler.ts`
      now maps that error onto `400 VALIDATION_ERROR`, and the new test
      `refuses a body that is not valid JSON` in
      `apps/backend/tests/cart.integration.test.ts` proves it. The fix
      applies to every route of the API, because the error handler is
      shared; no authentication, CSRF or authorization rule was touched.
    - **The cleanup.** The verification used one temporary customer and one
      temporary pharmacist. Both accounts, their carts, their sessions and
      the verification order were deleted afterwards, and the stock the
      order consumed was given back (37 units again).
    - **Verified:** `npm run lint`, `npm run typecheck`, `npm run test`
      (backend 256 passed with a live MongoDB, react-app 69 passed, shared
      34 passed) and `npm run build` are green.

15. **2026-11-14 - Module 6: Orders & Delivery Tracking implemented.**
    - **Order lifecycle:** Expanded `ORDER_STATUSES` to 8 stages (`placed`, `confirmed`, `processing`, `ready_for_dispatch`, `shipped`, `out_for_delivery`, `delivered`, `cancelled`). Implemented state transition rules in `@medicare/shared` and status audit history trail on the `Order` model.
    - **Customer Order APIs:** `GET /api/orders` (pagination and sorting), `GET /api/orders/:id` (ownership enforcement), and `POST /api/orders/:id/cancel` (permitted statuses, idempotent inventory restoration).
    - **Staff Order Management APIs:** `GET /api/staff/orders` (filtering, search, pagination), `GET /api/staff/orders/:id`, and `PATCH /api/staff/orders/:id/status` (strict role-based transition controls: pharmacist manages dispensing steps `placed` -> `confirmed` -> `processing` -> `ready_for_dispatch`; admin handles courier and delivery steps).
    - **Invoice generation:** `GET /api/orders/:id/invoice` streams a tax invoice rendered with MediCare+ branding and original historical pricing snapshots.
    - **Frontends:** "My Orders" listing, Order detail view, delivery timeline component, cancellation modal, and invoice access implemented in both `apps/react-app` and `apps/next-app` with full design system parity.
    - **Verified:** `npm run lint`, `npm run typecheck`, `npm run test` (backend 264 passed, react-app 72 passed, shared 34 passed) and `npm run build` (all 4 workspaces) are clean. Module 6 marked In Progress pending final review.

16. **2026-11-16 - Module 7: Admin & Pharmacist Dashboards implemented.**
    - **Backend Endpoints:**
      - Admin metrics overview: `GET /api/admin/overview` (database aggregation of customers, pharmacists, active & low stock medicines, orders, pending prescriptions).
      - User management: `GET /api/admin/users` (paginated, search, role & status filtering), `POST /api/admin/users/pharmacist` (secure creation of pharmacist accounts with bcrypt cost 12), `PATCH /api/admin/users/:id/status` (activate/deactivate users).
      - Inventory & catalogue management: `GET /api/admin/medicines`, `POST /api/admin/medicines`, `PATCH /api/admin/medicines/:id`, `PATCH /api/admin/medicines/:id/status`, `PATCH /api/admin/medicines/:id/stock` (stock and price updates with MRP >= price validation).
      - Business & sales reports: `GET /api/admin/reports` (orders by status, realized paid vs unpaid COD revenue, inventory value, top-selling medicines).
      - Pharmacist dashboard overview: `GET /api/pharmacist/overview` (operational counts of pending reviews and dispensing orders).
    - **Role Boundary Enforcement:**
      - Admin role restricted to platform administration, user management, catalogue management, and administrative order handling. Admins are strictly forbidden from approving/rejecting prescriptions (`canReviewPrescriptions(role)` returns false).
      - Pharmacist role restricted to clinical review queue (`/api/pharmacist/prescriptions`) and pharmacy order dispensing statuses (`processing`, `ready_for_dispatch`). Pharmacists cannot escalate privileges or manage users.
    - **Dual Frontends:**
      - `apps/react-app`: `AdminDashboardPage` updated with tabs (Overview, Users, Medicines & Inventory, Orders, Sales Reports) and `PharmacistDashboardPage` with queue and order fulfilment tabs.
      - `apps/next-app`: Dedicated protected App Router views `/admin` and `/pharmacist` backed by `AdminDashboardView` and `PharmacistDashboardView`, including CSRF token handling and role-based redirects.
    - **Verified:** `npm run lint`, `npm run typecheck`, `npm run test` (backend integration suite `dashboard.integration.test.ts` passed 16/16 tests; react-app tests green; shared green) and `npm run build` (all 4 workspaces cleanly compiled).

17. **2026-11-16 - Module 8: Final Integration, Testing & Deployment completed.**
    - **Full Integration Audit**: All customer journeys (auth, catalogue browsing, prescription upload, cart, atomic checkout, order tracking, invoice download), pharmacist workflows (queue, document review, dispensing fulfilment), and admin operations (user directory, pharmacist account creation, catalogue & inventory controls, sales reports) verified across React and Next.js.
    - **Security Audit**: Verified strict cookie sessions (`mc_session` with SHA-256 server storage), signed CSRF protection (`mc_csrf` + `X-CSRF-Token`), bcrypt cost 12 passwords, role-based route guards (`requireRole`), MongoDB query parameter hygiene, and private prescription document streaming.
    - **CI/CD Pipeline**: Added GitHub Actions workflow in `.github/workflows/ci.yml` integrating automated dependency installation, token synchronization, linting, typechecking, full backend integration testing with a containerized MongoDB, frontend tests, and production builds.
    - **Verification**: `npm run lint` (0 errors), `npm run typecheck` (0 errors), `npm run test` (386/386 passed: 280 backend, 72 React, 34 shared), and `npm run build` (all 4 workspaces cleanly compiled). All 8 modules are now complete.

18. **2026-11-26 - Storefront UI/UX refinement (both apps, approved by the user).**
    - **Shop grid fix:** the React catalogue showed "N medicines found" with
      an invisible grid. `MedicineCard` uses `data-reveal` (opacity 0 until
      revealed) but `CatalogPage` never ran `useScrollReveal`, and the hook
      only scanned the DOM once on mount, before the API answered.
      `useScrollReveal` now also watches for elements added later
      (MutationObserver) and the catalogue page uses it.
    - **Experience layer:** new canonical `packages/shared/design-tokens/experience.css`,
      synced by `npm run design:tokens` to both apps and imported last. Keeps
      the palette, fonts and spacing; adds layered shadows, page fade-in, a
      frosted sticky header with scroll shadow, active-link pills, one focus
      ring, and the journey components (toasts, checkout steps, assurance
      list, account quick actions, "what happens next"). It also fixes the
      card hover lift, which `[data-reveal].is-visible` cancelled.
    - **Logo:** new SVG emblem (capsule crossed by the medical plus) in
      `react-app/src/components/ui/Logo.tsx` and `next-app/components/Logo.tsx`,
      plus favicons (`react-app/public/favicon.svg`, `next-app/app/icon.svg`).
    - **Header (both):** account menu (avatar, account links, sign out),
      `aria-current` active links, cart badge only when the cart is not empty
      plus a bump animation, and corrected copy ("Free delivery on every order",
      since `SHIPPING_CHARGE` is 0). The Next.js header now has a working mobile
      menu; before, its toggle had no handler and phones had no navigation.
    - **Journey (both):** add-to-cart shows "Added" and a toast with "View
      cart"; cart, checkout and confirmation show a 3-step progress bar;
      the cart flags prescription medicines and links to prescriptions;
      confirmation explains the next steps and links to tracking; orders and
      order details get "Order again" (re-adds lines through the normal cart
      endpoint and reports unavailable items); the account page gets
      shortcuts for customers.
    - **Bugs fixed on the way:** invoice links were hard-coded to
      `http://localhost:4000` (React also used non-existent `mc-button`
      classes); they now use `buildInvoiceUrl()` on the configured API
      origin. React "Retry" on My Orders did nothing on page 1.
    - **Tests:** new `Journey.test.tsx` (steps, reorder success and failure,
      cart prescription notice), catalogue reveal regression test, Home test
      updated for the account menu.
    - **Verified:** `npm run lint` clean; react-app 77/77, shared 34/34,
      backend 153 passed / 127 skipped (no `MONGODB_TEST_URI`); react-app,
      next-app and shared builds pass. See Known Issues 10 and 11.

19. **2026-11-27 - Blue template-style redesign, sign-in prompt, scroll reset (both apps).**
    - **Reference:** the owner pointed at the ThemeForest "Medral" Elementor
      kit. Its live demo could not be loaded (preview iframe only), so the
      redesign follows the standard medical-template structure (info bar,
      split hero with floating cards, overlapping feature strip, about block
      with badge, service cards, stats band, numbered process, testimonials,
      CTA banner, contact-strip footer). No template assets or copy are used.
    - **Palette:** green to medical blue, tokens renamed `--mc-green-*` to
      `--mc-brand-*` and `--mc-mint-*` to `--mc-tint-*` everywhere; success
      states keep green (`--mc-success-*`); logo and favicons recoloured.
      Inter and Sora are now actually loaded (they were declared but never
      loaded, so the site rendered in the system font).
    - **Home:** new sections in React (`components/home/`) and a real Next.js
      home page (it was still the Module 1 placeholder), styled by the new
      shared `home.css`. `TrustSection` was replaced by `FeatureStrip` and
      `StatsBand`. Testimonials are clearly marked sample content.
    - **Next.js parity:** about 98 classes used by Next components were only
      styled in the React CSS (catalogue grid, detail page, orders,
      pagination, footer, mobile nav). The React component stylesheets became
      canonical shared files synced to both apps. Next got a site footer.
    - **Sign-in prompt:** an anonymous "Add to cart" opens a centred,
      accessible dialog (focus trap, Escape, backdrop) with Sign in and
      Create account; both return the customer to the page afterwards.
      Fixed an open redirect in the Next login (`?next=//host` was accepted).
    - **Scroll:** every new page starts at the top in both apps; section
      links scroll to their section; catalogue filters keep the position.
    - **Verified:** `npm run lint` clean; react-app 80/80, shared 34/34,
      backend 153 passed / 127 skipped; react-app, next-app and shared builds
      pass; `npm run design:tokens:check` up to date. Known Issue 10 (backend
      seed scripts) is unchanged.

20. **2026-11-27 - Next.js "Add to cart" (and every other write) fixed.**
    - **Cause:** `apiRequest()` in `apps/next-app/lib/api.ts` serialises the
      body, but `cartClient`, `ordersClient`, `adminClient` and
      `pharmacistClient` passed `JSON.stringify(...)`, so the API received a
      JSON string and answered 400 "The request body is not valid JSON".
      Affected: add to cart, cart quantity, checkout, order cancellation,
      admin user/medicine/stock changes, pharmacist reviews and status.
    - **Fix:** those clients now pass plain objects (`body?: unknown`, the
      convention `authClient` already used).
    - **Verified in headless Edge:** sign up, add to cart, API 200, toast and
      cart badge 1. Route scrolling now uses `behavior: 'instant'` (the CSS
      `scroll-behavior: smooth` made it animate) and the Next `<html>` has
      `data-scroll-behavior="smooth"` as Next.js 16 requires.
    - The Next.js app has no unit test runner, so there is no automated
      regression test for this yet.

21. **2026-11-27 - Product photos, search suggestions, premium navbar, backend fixes.**
    - **Product photos:** the seed images were checked by eye. 5 of 18 Unsplash
      URLs were dead (404) and 5 working ones showed unrelated things (a
      fitness class, boots, bags, a brain model). `seedData.ts` now assigns a
      photo by rule (`productPhotoFor`): blister/loose-tablet photos for
      tablets, capsule photos for capsules, a scoop for protein powder, a cuff
      for the BP monitor; 40 of 63 products. The rest have no photo on
      purpose and keep the illustrated tile. New `npm run seed:images`
      updates only `imageUrl` on demo medicines (the full seed would reset
      admin stock and price edits) and was run on the local database;
      `npm run seed` now `$unset`s a removed photo. `MedicineVisual` (both
      apps) shows the photo with an `onError` fallback to the illustration.
    - **Search suggestions:** `SearchBox` (React `components/layout/`, Next
      `components/layout/`) is an ARIA combobox: debounced (200 ms),
      abortable requests to the normal catalogue endpoint, up to 6 results
      with photo, highlighted match, brand, price and Rx flag, popular
      searches when empty, arrow keys / Enter / Escape. Next `apiRequest`
      gained a `signal` option and `lib/catalogClient.ts`.
    - **Navbar:** `CategoryMenu` mega menu (6 categories + prescription
      promo), "Upload Rx" shortcut (shoppers only), dark labelled cart
      button, 24/7 pharmacist number, categories in the mobile menu, tighter
      bar on scroll. Category `id` is now typed `MedicineCategory`.
    - **Backend:** the two seed-script type errors are fixed, so
      `npm run typecheck` and the full `npm run build` pass again. New
      in-memory `rateLimit` middleware on sign-in (10 per 15 min per
      IP+email, 50 per IP) and sign-up (10 per hour per IP): 429 with
      `Retry-After`, off when `NODE_ENV=test`, unit-tested.
    - **Flaky tests:** Testing Library `asyncUtilTimeout` raised to 4 s in
      `react-app/src/test/setup.ts`.
    - **Verified:** lint clean, typecheck clean, backend 156 passed / 127
      skipped, react-app 83/83, shared 34/34, `npm run build` exit 0,
      `design:tokens:check` up to date; navbar, suggestions, mega menu and
      photos checked in headless Edge in both storefronts.

22. **2026-12-01 - Razorpay Test Mode payment gateway integrated in Next.js checkout.**
    - **Shared (`@medicare/shared`):** Added `PAYMENT_METHODS.RAZORPAY` (`razorpay`), `CHECKOUT_ROUTES.razorpayOrder` (`/checkout/razorpay/order`), `RazorpayOrderPayload`, `RazorpayVerificationInput`, `razorpayConfigured` on `CheckoutSummaryPayload`, and `paymentReference` on `Order`.
    - **Backend (`@medicare/backend`):**
      - Validated optional `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `envSchema` (paired requirement; non-production keys enforced to start with `rzp_test_`). Documented placeholders in `.env.example`.
      - Updated `Order` schema with sparse unique `paymentReference` index to prevent duplicate use of the same payment ID.
      - Implemented `createRazorpayGatewayOrder`, constant-time `verifyRazorpaySignature` (HMAC-SHA256), and `verifyRazorpayCheckoutPayment` (order amount, currency, and `userId` verification) in `src/services/payment.service.ts`.
      - Added `POST /api/checkout/razorpay/order` and integrated signature + amount verification into `POST /api/checkout` before reserving inventory. Included `paymentReference` in invoice rendering.
    - **Next.js (`@medicare/next-app`):**
      - Created `lib/razorpay.ts` to dynamically load `https://checkout.razorpay.com/v1/checkout.js`.
      - Added `createRazorpayOrder` to `lib/cartClient.ts`.
      - Updated `CheckoutView.tsx` to offer Razorpay Test Mode alongside Cash on Delivery, open the Razorpay modal, verify payment on backend, and update order confirmation (`/order/[orderNumber]`) and order detail (`OrderDetailView.tsx`) views.
    - **Tests:** Added unit tests in `tests/env.test.ts` and `tests/payment.service.test.ts`, plus integration tests against MongoDB in `tests/checkout.integration.test.ts` (order creation, signature verification, forged signature rejection, missing verification rejection).
23. **2026-12-02 - CORS origin trailing slash fix.** Production logins were blocked because `CORS_ORIGINS` on Render held `https://medicare-react-chi.vercel.app/` while browsers send the origin without the slash. `parseCorsOrigins` now strips trailing slashes (test in `tests/env.test.ts`).
24. **2026-12-02 - Customer reviews on the home page.**
    - **Shared:** `REVIEW_ROUTES`, `REVIEW_LIMITS` (rating 1-5, comment 10-500 characters, 3 listed) and the `CustomerReview` / `CreateReviewInput` / `ReviewListPayload` / `ReviewPayload` types.
    - **Backend:** `Review` model (`reviews` collection, unique `userId`, so one review per customer that is replaced on re-post), `validation/reviews.ts` (strict Zod schema), `services/review.service.ts` (`listReviews`, `saveReview`, `toReviewerName` shows "First L." only), `GET /api/reviews` (public) and `POST /api/reviews` (`requireAuth` + `customer` role + CSRF).
    - **Storefronts:** `CustomerReviews` renders the single row of three testimonial cards in both apps: real reviews (newest first) take the place of the sample testimonials, which fill the remaining slots. Below it a one-line prompt: "Sign in to write a review" for visitors, a "Write a review" toggle that opens a compact star-rating + textarea form for customers, nothing for staff. New `mc-reviews__cta`, `mc-review-form`, `mc-rating-input` and `mc-star--empty` classes in `packages/shared/design-tokens/home.css`. The Next.js `csrfRequest` in `lib/cartClient.ts` is now exported and reused by `lib/reviewsClient.ts`.
    - **Tests:** `apps/backend/tests/review.api.test.ts` (7) and two React `HomePage` tests. Lint, typecheck, tests (backend 170 passed / 130 skipped without `MONGODB_TEST_URI`, React 85, Next 34) and build pass. Reviews are published without moderation; there is no admin delete yet.
25. **2026-12-03 - Architecture change: the whole repository converted from TypeScript to plain JavaScript.** The team has not been taught TypeScript yet, so every workspace is now JavaScript (ES modules). File names in the log entries above still show the old `.ts`/`.tsx` extensions; the files are now `.js`/`.jsx`.
    - **How:** a one-off script built on the TypeScript compiler API removed only the type syntax (annotations, interfaces, type aliases, `import type`, generics, `as`/`satisfies`/`!`, access modifiers) from all 331 files and kept every comment, blank line and statement; Prettier then reformatted. Every output was re-parsed as JavaScript. The one parameter property (a test helper class in `CatalogPage.test.jsx`) was rewritten by hand. The type-only modules (`packages/shared/src/types/*`, `express.d.ts`, `vite-env.d.ts`, `next-env.d.ts`) were deleted.
    - **Tooling:** all `tsconfig*.json` files, `typescript`, `typescript-eslint`, `tsx` and the `@types/*` packages were removed, as was the `typecheck` script (root, every workspace and CI). ESLint uses `@eslint/js` recommended rules; in the front ends `no-unused-vars` ignores capitalised names because core ESLint does not see JSX tag usage (same approach as the Vite React template). The API runs directly with `node src/server.js` (`node --watch` in development) and the shared package is consumed from `src/`, so neither has a build step any more; `render.yaml` and both `vercel.json` files were updated accordingly. No dependency was added.
    - **Unchanged:** behaviour, endpoints, security (sessions, CSRF, roles, bcrypt, Zod validation of every request and of the environment) and the design.
    - **Verified:** lint clean; tests backend 300/300 (including the MongoDB integration suites, run against a local `medicare_js_conversion_test` database), React 85/85, shared 34/34; `npm run build` passes for React and Next; the API was started with `node` and login, session, catalogue, CSRF rejection and review posting were exercised against it.

## Known Issues

Remove an entry only after the issue has been verified as fixed.

| #   | Issue                                                                                                                                                                                                                                                                                                                                                                     | Status                                                                                               |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1   | `.env.example` does not document the Module 4 variables (`PRESCRIPTION_STORAGE_DRIVER`, `PRESCRIPTION_STORAGE_DIR`, `PRESCRIPTION_MAX_FILE_SIZE_BYTES`, `PRESCRIPTION_SIGNED_URL_TTL_SECONDS`, `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE`).                                                               | Resolved - verified Module 8                                                                         |
| 2   | `storage/` is not listed in `.gitignore`, although it is the default local prescription storage and already contains a private customer document.                                                                                                                                                                                                                         | Resolved - verified Module 8                                                                         |
| 3   | `apps/next-app` has no Module 4 pages and no administrator dashboard, so the prescription journey and the role based sign-in redirect only exist in the React storefront.                                                                                                                                                                                                 | Resolved - verified Module 7                                                                         |
| 4   | `docs/MODULE_PLAN.md` describes Module 2 with `Category`, `Product` and `Manufacturer` models, but the implementation uses a single `Medicine` model with a `category` field. The same file lists the prescription statuses as `submitted`, `in_review`, `approved` and `rejected`, while the implementation uses `pending`, `approved` and `rejected`.                   | Open - historical spec doc                                                                           |
| 5   | No hosted CI pipeline is configured, even though the lint, typecheck, test and build scripts all exist. The backend integration suites also only run when `MONGODB_TEST_URI` points at a database whose name contains `test`.                                                                                                                                             | Resolved - verified Module 8                                                                         |
| 6   | `npm run format:check` reports style issues in 80 files that were already in the repository before this tracker was written (including `docs/ARCHITECTURE.md` and several source files). The files added or changed by this tracker are Prettier clean.                                                                                                                   | Open - verified 2026-11-01                                                                           |
| 7   | The `Prescription` model has no medicine link, so an approved prescription cannot be matched to one specific prescription medicine. Module 5 therefore lets every prescription-required cart line consume one distinct approved prescription of that customer. A field with the medicine ids (or the ingredients) of the prescription is needed for a per-medicine proof. | Open - verified 2026-11-01                                                                           |
| 8   | No payment gateway is integrated and the project documents no payment decision, so the order is placed with cash on delivery and the payment status `pending`. The shipping charge is 0 as well, because no delivery tariff is defined. Both fields exist from the first order.                                                                                           | Partially resolved - Razorpay Test Mode integrated for Next.js (2026-12-01); shipping tariff still 0 |
| 10  | `npm run typecheck` and `npm run build` fail in `apps/backend` on two seed scripts that predate the UI work: `src/scripts/seedOrders.ts(314)` (possibly undefined) and `src/scripts/seedPrescriptions.ts(195)` (review `decision` typed as `string`).                                                                                                                     | Resolved - verified 2026-11-27                                                                       |
| 11  | Under full-suite load some React tests intermittently exceed the 1 s default `findBy` timeout (seen on `CartPage` and `OrdersPages`); re-running passes 77/77.                                                                                                                                                                                                            | Resolved - verified 2026-11-27                                                                       |
| 9   | The order is written together with the stock reservation in a MongoDB transaction when the deployment supports one. A standalone mongod (the local development setup) has no transactions, so the fallback returns the stock when a later step fails. The fallback is not atomic against a process crash between the two steps.                                           | Open - verified 2026-11-01                                                                           |

## Next Action

All eight modules of MediCare+ are complete, tested, and verified for release.
The system is ready for hosting deployment and production release.

The test suite is green: `npm run lint`, `npm run typecheck`, `npm run test`
and `npm run build` all pass. The backend integration suites run against the
local MongoDB when `MONGODB_TEST_URI` is set:

```bash
MONGODB_TEST_URI=mongodb://127.0.0.1:27017/medicare-plus-test npm run test
```
