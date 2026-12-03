# MediCare+ Project Context

A concise technical reference for future development. It describes the
architecture that actually exists in the repository, verified on 2026-11-01.
The progress of the project lives in `TRACKER.md`, the working rules live in
`AGENTS.md`.

## Project overview

MediCare+ is an online pharmacy ordering system: customers browse a medicine
catalogue, upload prescriptions, have them reviewed by a pharmacist, order
medicines and follow the delivery.

| Field          | Value                                                           |
| -------------- | --------------------------------------------------------------- |
| Package name   | `medicare-plus` (private, `0.1.0`)                              |
| Layout         | npm workspaces monorepo (`apps/*`, `packages/*`)                |
| Node.js        | `>= 20.19.0` (Node 22 LTS recommended)                          |
| Language       | JavaScript everywhere (no TypeScript), ESM (`"type": "module"`) |
| API            | Express 5 under the `/api` prefix, JSON over HTTP               |
| Database       | MongoDB via Mongoose 9                                          |
| Current module | Module 6 - Orders & Delivery Tracking (In Progress)             |

## Monorepo structure

```
online-pharmacy/
|- apps/
|  |- react-app/          # @medicare/react-app  - React 19 + Vite 7 storefront
|  |- next-app/           # @medicare/next-app   - Next.js 16 App Router storefront
|  `- backend/            # @medicare/backend    - Express 5 + Mongoose API
|- packages/
|  `- shared/             # @medicare/shared     - constants, utils, tokens
|- docs/                  # PRD, ARCHITECTURE, DESIGN_SYSTEM, MODULE_PLAN
|- scripts/               # sync-design-tokens.mjs
|- storage/prescriptions/ # default local private prescription storage
|- .env.example           # the documented environment variable names
|- eslint.config.js       # ESLint 9 flat config
`- package.json           # workspaces + the root scripts
```

The React storefront is the primary front end. The Next.js app is a second
storefront on the same design system; it currently covers the catalogue, the
medicine detail, the authentication pages, the account page, the cart and
the checkout, and the orders and delivery tracking journey, but not the
prescription journey and not the administrator dashboard.

## Frontend applications

### `apps/react-app` (React 19 + Vite 7)

- **Routing:** hash routing (`#/catalog`, `#/prescriptions/upload`, ...).
  `src/router/routes.js` holds the route table and the hash parser,
  `src/router/useHashRoute.js` the hook, `src/router/navigate.js` the
  navigation helper.
- **Pages** (`src/pages/`): `HomePage`, `CatalogPage`, `MedicineDetailPage`,
  `LoginPage`, `RegisterPage`, `AccountPage`, `PrescriptionsPage`,
  `PrescriptionUploadPage`, `PrescriptionDetailsPage`,
  `PharmacistPrescriptionsPage`, `PharmacistPrescriptionDetailsPage`,
  `AdminDashboardPage`, `PharmacistDashboardPage`, `OrdersPage`,
  `OrderDetailsPage`, `CartPage`, `CheckoutPage` and
  `OrderConfirmationPage`.
- **Components** (`src/components/`): `home/`, `catalog/`, `product/`,
  `prescriptions/`, `auth/`, `cart/`, `orders/`, `layout/` and the `ui/`
  primitives (`Button`, `Badge`, `Logo`, `SectionHeading`, `SkipLink`,
  `Container`, `Section`).
- **Services** (`src/services/`): `apiClient.js` (the typed fetch wrapper),
  `auth.js` (session and CSRF), `catalog.js`, `prescriptions.js`,
  `admin.js`, `staffOrders.js`, `orders.js`, `cart.js` and `checkout.js`.
- **State and hooks** (`src/auth/`, `src/hooks/`): `AuthProvider` restores the
  session on startup, `useCatalog` and `usePrescriptionDocument` own the data
  loading, `useDebouncedValue`, `usePrefersReducedMotion` and `useScrollReveal`
  own the behaviour. `src/cart/CartProvider.jsx` owns the cart of the
  signed-in customer and `src/cart/cartContext.js` exposes `useCart()`,
  which falls back to an empty cart when no provider is mounted.
- **Styles** (`src/styles/`): `tokens.css` (synced), `base.css`,
  `components.css`, `sections.css`, `animations.css`, `catalog.css`,
  `auth.css`, `prescriptions.css`, `admin.css`, `cart.css`.
- **Tests** (`src/test/`): React Testing Library suites next to the code, with
  `apiMock.js`, `prescriptionApiMock.js` and `cartApiMock.js` as the network
  doubles.

### `apps/next-app` (Next.js 16 App Router)

- **Routes** (`app/`): `/`, `/catalog`, `/medicine/[slug]`, `/login`,
  `/register`, `/account`, `/prescriptions`, `/prescriptions/upload`,
  `/orders`, `/orders/[id]`, `/order/[orderNumber]`, `/cart`, `/checkout`,
  `/admin` and `/pharmacist`.
- **Server side** (`lib/`): `api.js` (the server-side API client, forwards the
  incoming cookie header), `authClient.js` (browser-side calls),
  `session.js` (`getServerUser()`, the server-side session guard),
  `admin.js`, `adminClient.js`, `pharmacist.js`, `pharmacistClient.js`,
  `orders.js`, `ordersClient.js`,
  `cartClient.js` (the browser-side cart and checkout calls with the CSRF
  token) and `cart.js` (the server-side reads that forward the cookie).
- **Cart components** (`components/cart/`): `CartProvider` and
  `CartContext` (the cart state), `AddToCartButton`, `CartView` (the cart
  page) and `CheckoutView` (the checkout page).
- The Next.js app never talks to MongoDB and never receives database
  credentials. It reads the catalogue through the Express API.

## Backend architecture

`apps/backend/src` is organised by responsibility:

| Directory     | Contents                                                                                                                                                                                                                                                               |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `config/`     | `env.js` (the Zod environment schema), `database.js` (the Mongoose connection), `session.js`, `paths.js`                                                                                                                                                               |
| `middleware/` | `requireAuth`, `requireRole`, `requireDatabase`, `csrf`, `prescriptionUpload`, `requestLogger`, `errorHandler`, `notFound`                                                                                                                                             |
| `models/`     | `Medicine`, `User`, `AuthSession`, `Prescription`, `Cart`, `Order` and the `models` registry with `ensureIndexes()`                                                                                                                                                    |
| `routes/`     | `health`, `medicine`, `auth`, `user`, `admin`, `prescription`, `pharmacist`, `cart`, `checkout`                                                                                                                                                                        |
| `services/`   | The business logic: `auth`, `session`, `password`, `catalogQuery`, `medicine`, `prescription`, `prescriptionUpload`, `notification`, `fileSignature`, `adminBootstrap`, `adminPromotion`, `cart`, `checkout`, `order`, `payment`, `prescriptionAccess`, and `storage/` |
| `validation/` | The Zod request schemas: `auth`, `catalog`, `prescriptions`, `cart`                                                                                                                                                                                                    |
| `utils/`      | `ApiError`, `asyncHandler`, `response`, `cookies`                                                                                                                                                                                                                      |
| `scripts/`    | `seed.js`, `seedData.js`, `createUser.js`, `createAdmin.js`, `promoteUserToAdmin.js`                                                                                                                                                                                   |

Conventions that hold everywhere:

- A route validates its input, calls a service and sends the answer. The
  business rules live in the service layer.
- `asyncHandler` wraps the async handlers, `ApiError` carries an HTTP status
  and a machine readable code, and `errorHandler` renders the error envelope.
- `requireAuth` resolves the session, `requireRole(...roles)` enforces the
  role, `requireDatabaseConnection` fails with `503 DATABASE_UNAVAILABLE` when
  MongoDB is not connected.
- The app is created by `createApp()` in `app.js`, separate from the server
  bootstrap in `server.js`, so the tests can mount the app without a port.
- The Mongoose connection runs with `autoIndex: false`; the indexes are created
  explicitly and deterministically by `ensureIndexes()` on every boot.

## Database and models

The connection string comes from `DATABASE_URL`. The API boots without a
database; `GET /api/health/db` then reports it as disconnected.

### `medicines` (`Medicine`)

`name`, `slug` (unique, lowercase kebab-case), `description`, `brand`,
`category` (from `MEDICINE_CATEGORY_VALUES`), `price`, `mrp` (never below
`price`), `stock`, `imageUrl?`, `requiresPrescription`, `dosageForm`,
`strength?`, `packSize?`, `isActive`, `isDemo`, `createdAt`, `updatedAt`.
Indexes start with `isActive`, because every public query filters on it.

### `users` (`User`)

`name`, `email` (unique, lowercased), `passwordHash` (bcrypt, `select: false`),
`phone?`, `role` (`customer` | `pharmacist` | `admin`), `isActive`,
`deliveryAddress?` (the last address the customer ordered to), `createdAt`,
`updatedAt`. The delivery address holds `fullName`, `phone`, `line1`,
`line2?`, `city`, `state`, `postalCode` (checked against
`POSTAL_CODE_PATTERN`) and `country`. It is **not** part of the public user
payload, because it is customer data.

### `auth_sessions` (`AuthSession`)

`userId`, `tokenHash` (SHA-256 of the session token, unique), `expiresAt`,
`lastUsedAt`, `userAgent?`, `ip?`, `createdAt`, `updatedAt`. A TTL index on
`expiresAt` lets MongoDB delete the expired sessions; no cleanup job exists.

### `prescriptions` (`Prescription`)

`userId`, `fileKey` (server-generated private storage key, unique, pattern
validated), `originalFileName`, `mimeType` (`application/pdf`, `image/jpeg`,
`image/png`), `fileSize`, `status` (`pending` | `approved` | `rejected`),
`reviewedBy?`, `reviewedAt?`, `rejectionReason?`, `replacesPrescriptionId?`,
`reviews[]` (append-only audit trail: `decision`, `reviewedBy`,
`reviewedByName`, `reviewedAt`, `rejectionReason?`), `createdAt`, `updatedAt`.

Cross-field validation in the schema: a rejection always carries a reason, an
approval never keeps one, and a pending prescription carries no review.

### `carts` (`Cart`)

`userId` (unique), `items[]` (`medicineId`, `quantity`,
`addedAt`, `updatedAt`), `createdAt`, `updatedAt`. The cart stores only
the medicine id and the quantity. Every other field of the public cart line
is read live from the catalogue, so the cart can never carry a price, a name
or a stock of its own.

### `orders` (`Order`)

`orderNumber` (unique, `MCX-YYYYMMDD-XXXXXXXX`), `userId`,
`idempotencyKey?` (unique, sparse), `items[]` (the snapshot of every
line: `medicineId`, `name`, `brand`, `slug`, `price`, `quantity`,
`lineTotal`, `requiresPrescription`, `prescriptionId?`),
`deliveryAddress` (the snapshot), `subtotal`, `shipping`, `total`,
`itemCount`, `paymentMethod` (`cod` | `razorpay`), `paymentStatus` (`pending` |
`paid` | `failed`), `paymentReference?` (unique, sparse), `status` (`placed`), `createdAt`, `updatedAt`.

### `reviews` (`Review`)

`userId` (unique: one review per customer, re-posting replaces it),
`authorName` (the "First L." display name snapshot), `rating` (1-5),
`comment` (10-500 characters), `createdAt`, `updatedAt`. `GET /api/reviews`
is public and lists the 3 newest; `POST /api/reviews` needs a customer
session and the CSRF token. On the home page they replace the sample
testimonials in the single row of three cards (`CustomerReviews` in both storefronts). Reviews are published
without moderation.

### Order snapshots

The item and address values are snapshots: a later price change, a renamed
medicine or a changed address never rewrites the history of an order. The
order status starts at `placed`; the fulfilment states belong to Module 6.

## Authentication and authorization approach

The Express API is the single authentication authority for both front ends.

- `POST /api/auth/register` creates a customer account and signs it in.
- `POST /api/auth/login` verifies the credentials and starts a session.
- `POST /api/auth/logout` invalidates the session on the server.
- `GET /api/auth/me` returns the account of the current session (401 without
  one).
- `GET /api/users/me` and `PATCH /api/users/me` return and update the profile
  (name and phone only).
- `GET /api/admin/users` lists the accounts (administrators only).

The session token is 32 cryptographically random bytes. Only its SHA-256 hash
is stored in MongoDB; the raw token exists solely in the HTTP-only
`mc_session` cookie. Passwords are hashed with bcrypt (cost 12); a password
longer than the bcrypt limit is refused instead of being truncated.

Roles are `customer`, `pharmacist` and `admin`. The role always comes from the
server-side session, never from the request body. `requireAuth` resolves the
session, `requireRole(...roles)` rejects a caller with the wrong role (403).
A customer receives 403 on the administrative routes. The pharmacist
prescription routes accept `pharmacist` only.

### Role permissions

The three roles are strictly separated. An administrator manages the accounts
and the platform; it is never treated as a pharmacist, and it never reviews a
prescription.

| Permission                                      | Customer | Pharmacist | Admin                                    |
| ----------------------------------------------- | -------- | ---------- | ---------------------------------------- |
| Upload a prescription                           | yes      | no         | no                                       |
| Read the own prescription history               | yes      | no         | no                                       |
| Read the prescription of another customer       | no       | yes        | no                                       |
| Open the review queue                           | no       | yes        | no                                       |
| Approve or reject a prescription                | no       | yes        | no                                       |
| Open the administrator dashboard                | no       | no         | yes                                      |
| Read the account directory (`/api/admin/users`) | no       | no         | yes                                      |
| Create a pharmacist account                     | no       | no         | yes, through the one-time account script |
| Read or change the own cart                     | yes      | no         | no                                       |
| Place an order (checkout)                       | yes      | no         | no                                       |
| Read an order of the own account                | yes      | no         | no                                       |

The last row is the one-time `npm run user:create` script and not a route:
the console form that lets an administrator create a pharmacist from the
dashboard arrives with Module 7.

The cart and the checkout belong to the customer as well. The cart is
addressed through the id of the session, so there is no parameter that could
name somebody else's cart, and the checkout creates the order of the signed-in
customer. A pharmacist and an administrator receive 403 on every cart and
checkout route: the pharmacy staff manage the platform, they do not order
medicines through a customer cart.

The rule lives in one place, `canReviewPrescriptions(role)` in
`packages/shared/src/utils/auth.js`, and it returns true for the pharmacist
role only. The API uses it in `requireRole(USER_ROLES.PHARMACIST)` and in the
`isReviewer()` check of the customer prescription routes, and the React
storefront uses it for the navigation and for the review pages. The shared
helper is the reason the interface and the API can never drift apart.

The reviewer of a prescription is stored from the session, never from the
request: `reviewedBy` (and every entry of the `reviews` trail) holds the real
MongoDB `_id` of the pharmacist account that made the decision, and the
validation schema rejects a body that tries to name a reviewer.

Browser requests send `credentials: 'include'`, the API sends CORS headers
with `credentials: true` for the origins in `CORS_ORIGINS`, and the Next.js
server side forwards the incoming cookie header to the API.

### The first administrator

The first administrator is created by a one-time bootstrap, never through the
API and never on the server start.

```bash
npm run admin:create --workspace @medicare/backend
```

The script (`apps/backend/src/scripts/createAdmin.js`) reads three variables
from the environment - `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` - and
delegates to `bootstrapAdmin()`
(`apps/backend/src/services/adminBootstrap.service.js`), which:

- normalises the address with `normalizeEmail()`, so `Admin@Example.COM` and
  `admin@example.com` are the same account;
- validates the name and the address with the same Zod schemas the API uses
  and the password with the shared password policy (at least 12 characters, a
  letter and a number);
- hashes the password with `hashPassword()`, the same bcrypt implementation
  (cost 12) the API uses;
- assigns the role `admin` on the server - the role is never read from the
  input;
- refuses to run when an administrator already exists, and reports an address
  that already exists without creating a duplicate and without changing the
  existing account;
- never prints the password or the hash, and refuses to run in a production
  environment unless `--allow-production` is passed.

After the bootstrap the administrator signs in on the normal login page. The
role is read from MongoDB by `authenticateUser()`, the session is the ordinary
`mc_session` cookie and the protected routes accept the administrator through
`requireRole(USER_ROLES.ADMIN)`.

The sign-in sends the browser to the landing page of its role - the account
page for a customer, the review queue for a pharmacist and the administrator
dashboard for an administrator (`buildRoleHomeHash()` in
`apps/react-app/src/router/routes.js`). That redirect is a convenience; the
authorization is always enforced by the backend middleware.

### Promoting an account that already exists

An account that was registered as a customer can be promoted to administrator
by a one-time script. It is a separate operation from the bootstrap, because
the bootstrap creates an account and the promotion only changes the role of
one that already exists.

```bash
CONFIRM_ADMIN_PROMOTION=true npm run user:promote-admin --workspace @medicare/backend -- --email krishnasharma262728@gmail.com
```

The script (`apps/backend/src/scripts/promoteUserToAdmin.js`) reads the
address from `--email` (or from `PROMOTE_ADMIN_EMAIL`) and delegates to
`promoteUserToAdmin()`
(`apps/backend/src/services/adminPromotion.service.js`), which:

- refuses the promotion unless the confirmation is present - the script turns
  the `CONFIRM_ADMIN_PROMOTION=true` environment variable into that flag and
  the service refuses every call without it. The confirmation is passed when
  the command is started (`$env:CONFIRM_ADMIN_PROMOTION='true'`); the empty
  placeholder in `.env` never confirms anything;
- finds the account by its normalised address, so the spelling of the address
  does not matter;
- refuses an address that does not exist, an account that is already an
  administrator and an account with any other role - in all three cases
  nothing is written;
- writes the role and nothing else. The update is a conditional `$set` on the
  role of the one document it found, so the id, the name, the address, the
  phone number, the account status and the password hash stay exactly as they
  are. Only the `updatedAt` timestamp of the schema moves with the change;
- never returns a password or a hash, and the script never prints one.

The role is read from MongoDB on every protected request, so an account that
was just promoted already has the administrator permissions on its next
request - no new sign-in is needed. The public registration, the login and
the role middleware are untouched: a registration still receives the customer
role, a login never accepts a role and `requireRole` still decides on the
server what a caller may do.

## CSRF strategy

Signed double-submit tokens.

1. The client asks for `GET /api/auth/csrf`. The API issues a signed token and
   the matching `mc_csrf` cookie.
2. Every state-changing request sends the token in the `X-CSRF-Token` header.
3. The server compares the header with the signed cookie. A mismatch is
   answered with `403 CSRF_TOKEN_INVALID`.

The React client (`apps/react-app/src/services/auth.js`) keeps the token in
memory only and retries a request once with a fresh token when the API reports
`CSRF_TOKEN_INVALID`. The token is signed with `SESSION_SECRET`.

## The cart and the checkout

### The flow

1. The customer adds a medicine. The browser sends the medicine id and the
   quantity, nothing else.
2. The API reads the medicine from the catalogue, refuses an inactive or an
   unknown medicine, refuses a quantity that exceeds the stock or the cart
   limit, and raises the existing line instead of creating a second one.
3. `GET /api/cart` returns the cart with the live price, the live name, the
   live stock and the prescription flag of every line, plus the totals.
4. `GET /api/checkout/summary` returns the same numbers plus the
   prescription readiness of every line, the saved delivery address, the
   supported payment methods and the reasons why the checkout cannot be
   completed yet.
5. `POST /api/checkout` recalculates everything, reserves the stock,
   creates the order and empties the cart. The cart is emptied **only**
   after the order exists.
6. `GET /api/orders/:orderNumber` returns the stored order for the
   confirmation page. The order of another customer is reported as missing.

### The price is never taken from the browser

The cart line, the checkout summary and the order carry only values the
server calculated. The request bodies are validated by strict Zod schemas
(`apps/backend/src/validation/cart.js`) that do not accept a price, a total
or a medicine name at all, so a manipulated price is not ignored - it cannot
be expressed.

### The prescription rule

The Module 4 `Prescription` model has no medicine link. A generic approved
prescription therefore cannot prove that it covers one specific prescription
medicine, and pretending otherwise would be unsafe. The rule that is
implemented instead is the safest one the current schema supports:

- every cart line whose medicine has `requiresPrescription: true` needs one
  **distinct approved prescription of that customer**;
- a `pending` or a `rejected` prescription never qualifies;
- a prescription of another customer never qualifies;
- the `_id` of the approved prescription is snapshotted on the order line.

A later module can tighten the rule by adding the medicine ids (or the
ingredients) of the prescription to the document; the checkout service
(`apps/backend/src/services/checkout.service.js`) documents the change.

### The stock and the transaction

The stock is reserved with a conditional update, so it can never become
negative and two concurrent checkouts cannot oversell the last unit:

```js
await Medicine.findOneAndUpdate(
  { _id: medicineId, stock: { $gte: quantity } },
  { $inc: { stock: -quantity } },
);
```

The order creation and the stock reservation run inside a MongoDB
transaction when the deployment supports one. `supportsTransactions()` in
`apps/backend/src/config/database.js` probes the server once and caches the
answer. A standalone mongod (the local development setup) has no
transactions, so the fallback reserves the stock, writes the order and
returns the stock again when a later step fails. The fallback is not atomic
against a process crash between the two steps; that limitation is recorded in
`TRACKER.md`.

### The duplicate submission

`POST /api/checkout` accepts the `Idempotency-Key` header. The key is
stored on the order with a unique, sparse index, so a repeated submission
answers with the order that already exists (`duplicate: true`, HTTP 200)
instead of creating a second one. The browser generates the key per checkout
attempt and keeps it in memory only.

### The payment

`apps/backend/src/services/payment.service.js` supports both Cash on Delivery
(`cod`, starting with `paymentStatus: 'pending'`) and Razorpay Test Mode
(`razorpay`) in the Next.js storefront. When `RAZORPAY_KEY_ID` and
`RAZORPAY_KEY_SECRET` are configured, `POST /api/checkout/razorpay/order`
creates an INR Razorpay order for the server-calculated total and `POST /api/checkout`
verifies the HMAC-SHA256 payment signature, order ownership, and order amount
before marking the order `paymentStatus: 'paid'` and storing `paymentReference`.
The shipping charge is 0, because the project defines no delivery tariff; both
fields exist from the first order so a tariff can be added without rewriting stored orders.

## API conventions

- Every route lives under the `/api` prefix (`API_PREFIX` in
  `@medicare/shared`). The front ends build their URLs with `buildApiUrl()`,
  which accepts a base URL with or without the prefix.
- Every response uses the same envelope:

  ```json
  { "success": true, "data": {}, "meta": { "timestamp": "2026-01-01T00:00:00.000Z" } }
  ```

  Errors return `{ "success": false, "error": { "code", "message" } }` with
  400 for validation, 401 for a missing session, 403 for a wrong role or a
  CSRF failure, 404 for a missing resource, 409 for a conflicting state, 413
  for a file that is too large, 503 when MongoDB is disconnected and 500 for an
  unexpected error. A body that is not valid JSON is a mistake of the client,
  so the shared error handler answers it with `400 VALIDATION_ERROR` and the
  message `The request body is not valid JSON.` instead of a 500.

- Route paths live in `@medicare/shared` (`AUTH_ROUTES`, `USER_ROUTES`,
  `PRESCRIPTION_ROUTES`, `PHARMACIST_ROUTES`, ...), so the front ends never
  hard-code a path.
- The catalogue is read through `GET /api/medicines`
  (`search`, `category`, `availability`, `sort`, `page`, `limit`),
  `GET /api/medicines/categories`, `GET /api/medicines/slug/:slug` and
  `GET /api/medicines/:id`.
- The prescription routes are `POST /api/prescriptions`,
  `GET /api/prescriptions/me`, `GET /api/prescriptions/:id` and
  `GET /api/prescriptions/:id/file`. The pharmacist routes are
  `GET /api/pharmacist/prescriptions`,
  `GET /api/pharmacist/prescriptions/:id` and
  `PATCH /api/pharmacist/prescriptions/:id/review`; all three accept the
  `pharmacist` role only.
- The administrative route is `GET /api/admin/users`, restricted to the
  `admin` role with `requireRole(USER_ROLES.ADMIN)`.
- The cart routes are `GET /api/cart`, `POST /api/cart/items`,
  `PATCH /api/cart/items/:medicineId`,
  `DELETE /api/cart/items/:medicineId` and `DELETE /api/cart`. The checkout
  routes are `GET /api/checkout/summary`, `POST /api/checkout` and
  `GET /api/orders/:orderNumber`. All of them accept the `customer` role
  only, and every state-changing one carries the CSRF check. The
  `Idempotency-Key` header of the checkout is optional; when it is present
  a repeated submission answers with the order that already exists.
- The upload is `multipart/form-data`. The field name is `file`
  (`PRESCRIPTION_UPLOAD_FIELD_NAME`), the optional second field is
  `replacesPrescriptionId`. The browser sets the content type, because only it
  knows the boundary.

## Shared packages

`packages/shared` is the only place where the vocabulary of the product lives.

| File                             | Contents                                                                                                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/constants/app.js`           | `APP_NAME`, `API_PREFIX`, the local ports and origins, `DEFAULT_CURRENCY` (`INR`), `DEFAULT_LOCALE` (`en-IN`)                                                                   |
| `src/constants/auth.js`          | `AUTH_ROUTES`, `USER_ROUTES`, `USER_ROLES`, `CSRF_HEADER_NAME`, session defaults                                                                                                |
| `src/constants/catalog.js`       | `MEDICINE_CATEGORY_VALUES`, `DOSAGE_FORM_VALUES`, the sort options                                                                                                              |
| `src/constants/prescriptions.js` | The prescription statuses, decisions, file types, extensions, limits, pagination bounds and routes                                                                              |
| `src/constants/cart.js`          | The cart routes, the checkout routes, the idempotency header, the cart limits, the payment methods, the payment and order statuses, the shipping charge and the checkout issues |
| `src/utils/`                     | `apiUrl.js`, `auth.js` (the password policy and `canReviewPrescriptions`), `catalog.js`, `format.js`, `prescriptions.js`, `cart.js`, `redact.js`, `validation.js`               |
| `design-tokens/tokens.css`       | The canonical design tokens                                                                                                                                                     |

The package is consumed as `@medicare/shared` straight from `src/` (plain
JavaScript, no build step). The request and response shapes are described by
the Zod schemas in `apps/backend/src/validation` and by the comments next to
the code; the project is plain JavaScript and has no type declarations.

## Design system

- Canonical tokens: `packages/shared/design-tokens/tokens.css`.
- Canonical shared stylesheets (all in `packages/shared/design-tokens/`,
  copied by `npm run design:tokens`, never edit the app copies):
  `tokens.css`, `components.css`, `sections.css`, `catalog.css`,
  `animations.css`, `auth.css`, `prescriptions.css`, `cart.css`,
  `orders.css`, `home.css` (home page sections, page banners, footer) and
  `experience.css`. React imports them from `src/styles/`; Next.js imports
  them in `app/layout.jsx` **before** its own `globals.css` (so a Next-only
  rule still wins) and loads `home.css` and `experience.css` last.
  `base.css` and `admin.css` stay React-only.
- Palette: medical blue `--mc-brand-*` / `--mc-tint-*`, green only as
  `--mc-success-*`. Fonts Inter + Sora are loaded from Google Fonts in
  `react-app/index.html` and the Next root layout.
- Sign-in prompt: an anonymous "Add to cart" opens a centred dialog
  (`AuthPromptProvider` / `useAuthPrompt`, React `src/auth/`, Next
  `components/auth/`) with Sign in / Create account links that carry a
  return location. React: `#/login?next=<hash>` validated by
  `sanitizeReturnHash()`; Next: `/login?next=<path>` validated by
  `lib/returnPath.js` (rejects `//host` and `/\host`, open-redirect guard).
  Staff always land on their dashboard after signing in.
- Scroll: React `useRouteScroll` (in `App`) and Next `RouteScroll` (in the
  root layout) start each new page at the top, scroll `#section` links to
  their section, and keep the position on query-only changes.
- Next.js renders `SiteFooter` once in the root layout (pages no longer
  have their own footer).
- Product photos: `imageUrl` is assigned by `productPhotoFor()` in
  `apps/backend/src/scripts/seedData.js`, and only when a photo genuinely
  fits. `npm run seed:images` refreshes photos alone without touching stock
  or prices. `MedicineVisual` falls back to the illustrated tile when there
  is no photo or it fails to load; Next uses a plain `<img>` because admins
  may enter any image host.
- Header search: `SearchBox` (ARIA combobox, catalogue endpoint, debounced
  and abortable) and the `CategoryMenu` mega menu exist in both apps.
- Auth rate limits: `apps/backend/src/middleware/rateLimit.js` (in-memory,
  per process). Several API instances would need a shared store, and a
  reverse proxy needs `app.set('trust proxy', ...)` for real client IPs.
- Canonical experience layer: `packages/shared/design-tokens/experience.css`
  (shadows, motion, header, logo emblem, toasts, checkout steps, quick
  actions). Each app imports it **last** so it refines the app styles.
- Synced copies: `apps/react-app/src/styles/{tokens,experience}.css` and
  `apps/next-app/app/{tokens,experience}.css`. Never edit the copies.
- Shared UX building blocks (same API in both apps): `ToastProvider` /
  `useToast` (React `src/toast/`, Next `components/toast/`), `CheckoutSteps`,
  `ReorderButton`, `reorderItems()` in the cart client and
  `buildInvoiceUrl()` in the orders client (never hard-code the API origin).
- Scroll reveal: elements with `data-reveal` start hidden; a page that renders
  them must call `useScrollReveal` (it also picks up elements added later).
- Sync script: `scripts/sync-design-tokens.mjs`.
  `npm run design:tokens` copies the tokens, `npm run design:tokens:check`
  fails when a copy is stale (run it in CI).
- The full token reference and the component conventions live in
  `docs/DESIGN_SYSTEM.md`.
- CSS classes use the `mc-` prefix (`mc-button`, `mc-card`, `mc-field`, ...).
  Icons come from `lucide-react`.

## Environment variables

Names only - never the values. The API validates them with Zod on boot
(`apps/backend/src/config/env.js`); invalid values stop the process with a
readable error. `.env` is git-ignored and must never be committed.

| Variable                              | Used by | Purpose                                                             |
| ------------------------------------- | ------- | ------------------------------------------------------------------- |
| `NODE_ENV`                            | API     | `development` \| `test` \| `production`                             |
| `PORT`                                | API     | The port the API listens on (default 4000)                          |
| `DATABASE_URL`                        | API     | The MongoDB connection string                                       |
| `CORS_ORIGINS`                        | API     | Comma separated list of the allowed browser origins                 |
| `SESSION_SECRET`                      | API     | Signs the CSRF tokens (32+ characters, required in production)      |
| `SESSION_TTL_HOURS`                   | API     | The lifetime of a session in hours (default 24)                     |
| `COOKIE_SECURE`                       | API     | `auto` \| `true` \| `false` - the `Secure` attribute of the cookies |
| `COOKIE_SAMESITE`                     | API     | `lax` \| `strict` \| `none` - the `SameSite` policy of the cookies  |
| `COOKIE_DOMAIN`                       | API     | Optional cookie domain                                              |
| `PRESCRIPTION_STORAGE_DRIVER`         | API     | `local` (default) or `s3`                                           |
| `PRESCRIPTION_STORAGE_DIR`            | API     | The local storage directory (default `storage/prescriptions`)       |
| `PRESCRIPTION_MAX_FILE_SIZE_BYTES`    | API     | The upload limit (default 5 MB, max 50 MB)                          |
| `PRESCRIPTION_SIGNED_URL_TTL_SECONDS` | API     | The lifetime of a signed object-storage URL (default 120)           |
| `S3_BUCKET`                           | API     | The private bucket, required when the driver is `s3`                |
| `S3_REGION`                           | API     | The region of the bucket (default `us-east-1`)                      |
| `S3_ENDPOINT`                         | API     | An optional custom endpoint (MinIO, LocalStack)                     |
| `S3_ACCESS_KEY_ID`                    | API     | The object-storage access key                                       |
| `S3_SECRET_ACCESS_KEY`                | API     | The object-storage secret key                                       |
| `S3_FORCE_PATH_STYLE`                 | API     | `true` \| `false` - path style bucket URLs                          |
| `MEDICARE_USER_PASSWORD`              | script  | The password for `npm run user:create`, read from the environment   |
| `ADMIN_NAME`                          | script  | The display name of the administrator of the bootstrap              |
| `ADMIN_EMAIL`                         | script  | The address the administrator signs in with                         |
| `ADMIN_PASSWORD`                      | script  | The password of the administrator, read from the environment        |
| `CONFIRM_ADMIN_PROMOTION`             | script  | Must be `true` before `npm run user:promote-admin` writes anything  |
| `PROMOTE_ADMIN_EMAIL`                 | script  | The address of the account to promote, when no `--email` is given   |
| `VITE_API_BASE_URL`                   | React   | The API base URL of the browser (default `http://localhost:4000`)   |
| `API_BASE_URL`                        | Next.js | The server-side API base URL                                        |
| `NEXT_PUBLIC_API_BASE_URL`            | Next.js | The browser-visible API base URL                                    |

The prescription variables are not yet in `.env.example` (see the known issues
in `TRACKER.md`).

## Development commands

Run from `online-pharmacy/`.

| Command                                                                                            | Description                                                                                   |
| -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `npm run dev`                                                                                      | The three dev servers in parallel                                                             |
| `npm run dev:react`                                                                                | The Vite dev server (port 5173)                                                               |
| `npm run dev:next`                                                                                 | The Next.js dev server (port 3000)                                                            |
| `npm run dev:backend`                                                                              | The Express API with `node --watch` reload (port 4000)                                        |
| `npm run build`                                                                                    | Sync the tokens, then build React and Next (the API and shared package need no build)         |
| `npm run lint` / `npm run lint:fix`                                                                | ESLint across every workspace                                                                 |
| `npm run format` / `npm run format:check`                                                          | Prettier write / check                                                                        |
| `npm run design:tokens` / `npm run design:tokens:check`                                            | Sync the design tokens / verify the copies                                                    |
| `npm run seed --workspace @medicare/backend`                                                       | Seed the development catalogue                                                                |
| `npm run user:create --workspace @medicare/backend -- --email <email> --role <role> --name <name>` | Create a development pharmacist or administrator                                              |
| `npm run admin:create --workspace @medicare/backend`                                               | Create the first administrator from `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`          |
| `npm run user:promote-admin --workspace @medicare/backend -- --email <address>`                    | Promote one existing customer account to administrator (needs `CONFIRM_ADMIN_PROMOTION=true`) |
| `npm run preview --workspace @medicare/react-app`                                                  | Serve the production build of the storefront (port 4173)                                      |

The API, the two front ends and the preview server all have to be listed in
`CORS_ORIGINS`, otherwise the browser blocks the API calls. Origins are
matched exactly (scheme + host + port, no path); `parseCorsOrigins` strips a
trailing slash, so `https://app.vercel.app/` is accepted as
`https://app.vercel.app`. Vercel preview URLs are distinct origins and are not
allowed unless listed.

## Testing commands

| Command                                        | Description                              |
| ---------------------------------------------- | ---------------------------------------- |
| `npm run test`                                 | Every workspace that has a test script   |
| `npm run test --workspace @medicare/backend`   | The Supertest and unit suites of the API |
| `npm run test --workspace @medicare/react-app` | The React Testing Library suites         |
| `npm run test --workspace @medicare/shared`    | The shared utility suites                |
| `npm run test:watch`                           | The watch mode of the workspaces         |

The backend integration suites (`*.integration.test.js`) need a reachable
MongoDB and are skipped without one. The last verified run on 2026-11-02 was:

- backend: 18 test files passed - 256 tests passed (the integration suites ran
  against the local MongoDB).
- react-app: 14 test files passed - 69 tests passed.
- shared: 6 test files passed - 34 tests passed.

## Important architectural decisions

1. **The API is the only authority.** The front ends never talk to MongoDB and
   never hold a database credential. The Next.js server forwards the incoming
   cookie header to the API, so the session check always happens server side.
2. **The session lives in a server-managed cookie.** Only the hash of the token
   is stored, so a database leak does not hand over live sessions.
3. **CSRF everywhere that changes state.** The token is signed with the same
   secret and kept in memory by the browser.
4. **The role comes from the session, never from the request.** The API decides
   what a caller may do; the interface only renders what the API allows.
5. **Prescription documents are private.** The storage key is generated by the
   server, is never returned by the API and is validated against a strict
   pattern on every read, so a path traversal is impossible. The document is
   streamed through `GET /api/prescriptions/:id/file` with `private, no-store`
   headers.
6. **Storage is an adapter.** `PrescriptionStorageAdapter` has a local driver
   (development, single node) and an S3 driver (private bucket, server-side
   encryption). The routes do not know which one is active.
7. **The upload is validated three times.** Extension, declared MIME type and
   the magic bytes of the content have to agree, and the size limit is enforced
   on the parsed body.
8. **The review trail is append-only.** Decisions are pushed into `reviews`,
   and a replacement prescription is a new document, so the audit history of
   the original is never lost. A review is a compare-and-swap on `pending`, so
   two reviewers can never both decide.
9. **The vocabulary is shared.** Statuses, roles, routes and limits live in
   `@medicare/shared`, so the server and the interfaces can never drift apart.
10. **One design token file.** Both front ends read the same tokens, so the
    Next.js app cannot drift away from the React app visually.
11. **The first administrator is bootstrapped, never registered.** A public
    registration always receives the customer role, so the only way to create
    an administrator is the one-time script, which reads its credentials from
    the environment and refuses to run twice.
12. **A redirect is never an authorization.** The storefront sends a signed-in
    account to the landing page of its role, but every protected page and
    every protected route checks the role of the session on the server again.
    Hiding a page in the interface never grants or denies a permission.
13. **A role is never changed through the API.** There is no route that
    promotes, demotes or otherwise writes the role of an account. The role is
    written in exactly two places: the one-time bootstrap and the one-time
    promotion script, both of which run by hand, both of which need an
    explicit confirmation and neither of which is reachable over HTTP.
14. **The roles are strictly separated.** Only a pharmacist reviews a
    prescription. An administrator manages the accounts and the platform, is
    never treated as a pharmacist and receives 403 on the review routes. The
    single definition of that rule is `canReviewPrescriptions()` in the
    shared package, so the API and both front ends always agree on it.
15. **The cart belongs to the customer.** The cart is addressed through the
    id of the session and never through a parameter, so a customer can never
    reach the cart of somebody else. A pharmacist and an administrator
    receive 403; they manage the platform, they do not order medicines
    through a customer cart.
16. **The server owns every number.** The price, the name, the stock, the
    totals and the prescription readiness are calculated by the API from the
    current catalogue. The request schemas do not even accept a price or a
    total, so a manipulated price cannot be expressed.
17. **The stock is reserved, never decremented blindly.** The reservation is
    a conditional update on `stock: { $gte: quantity }`, so the inventory
    can never go negative and a concurrent checkout cannot oversell the last
    unit. The order and the reservation are written in a transaction when the
    deployment supports one, and the fallback returns the stock when a later
    step fails.
18. **A repeated checkout is answered, not repeated.** The optional
    `Idempotency-Key` header is stored on the order with a unique, sparse
    index, so a double click answers with the order that already exists
    instead of creating a second one.
19. **No payment gateway is invented.** The project documents no payment
    decision, so the only method is cash on delivery with a pending payment
    status, and the shipping charge is 0 because no tariff is defined. Both
    fields exist from the first order.

## Verified implementation details that future modules need

- The catalogue is a single `Medicine` model with a `category` field, not the
  separate `Category`, `Product` and `Manufacturer` models that
  `docs/MODULE_PLAN.md` still describes. `docs/MODULE_PLAN.md` is out of date on
  this point.
- The prescription statuses are `pending`, `approved` and `rejected` (not
  `submitted` / `in_review`). `pending` means uploaded and waiting for a
  pharmacist.
- A prescription carries `requiresPrescription` on the medicine, not on the
  prescription. The rule "only an approved prescription can be dispensed" is
  implemented in the cart (Module 5) and is documented in the section about
  the cart and the checkout.
- The review route accepts `{ decision: 'approve' }` or
  `{ decision: 'reject', rejectionReason: '...' }`. A rejection reason is
  required for a rejection (10 to 600 characters) and rejected on an approval.
- The pagination defaults are page 1, limit 10, maximum limit 50 and a
  maximum page of 1000. The payload carries `page`, `limit`, `totalItems`,
  `totalPages`, `hasNextPage` and `hasPreviousPage`.
- The review queue payload adds `pendingCount` and the customer details
  (`name`, `email`, `phone`) next to each prescription.
- A customer only ever sees their own prescriptions. A document of another
  customer is reported as `404`, so the API never confirms that somebody
  else's document exists.
- The review queue, the review detail and the review decision belong to the
  pharmacist role alone. An administrator receives 403 on
  `/api/pharmacist/*` and 404 on the prescription of another customer, because
  it is not a reviewer either.
- `reviewedBy` and every entry of the `reviews` trail hold the real MongoDB
  `_id` of the pharmacist account of the session. The review body is validated
  with a strict schema, so a request can never name a reviewer.
- The upload limit is 5 MB by default, and the accepted formats are PDF, JPEG
  and PNG.
- The notification service is an extension point with a log-only
  implementation today; a real delivery mechanism is still open.
- The prescription pages exist only in the React storefront. The Next.js
  parity is still an open decision.
- The administrator landing page exists only in the React storefront as the
  hash route `#/admin` (`AdminDashboardPage`). The Next.js storefront still
  sends every role to `/account` after the sign-in and has no admin route.
- The administrator bootstrap is `npm run admin:create --workspace
@medicare/backend`. It reads `ADMIN_NAME`, `ADMIN_EMAIL` and
  `ADMIN_PASSWORD` from the environment (the `.env` file of the monorepo) and
  refuses to create a second administrator.
- The one-time promotion of an existing account is `npm run user:promote-admin
--workspace @medicare/backend -- --email <address>` with
  `CONFIRM_ADMIN_PROMOTION=true` in the environment. It writes the role of
  one customer account and refuses every other case; there is no API route
  that changes a role.
- `signIn()` in the React `AuthProvider` returns the signed-in account, so the
  login page can route by the role the API reported.
- The backend integration suites only run when `MONGODB_TEST_URI` points at a
  database whose name contains `test`; without it they are skipped. On
  2026-11-01 the full suite ran against a local MongoDB with 255 backend
  tests, 69 React tests and 34 shared tests passing.
- The cart limits are 20 distinct medicines and 10 units of one medicine;
  they live in `CART_LIMITS` in the shared package.
- The order number is `MCX-YYYYMMDD-XXXXXXXX`. The `X` part is random, so
  two orders of the same day never share a number.
- The order status starts at `placed` and the payment status at `pending`.
  The fulfilment states belong to Module 6 and are added there, so a stored
  order never has to be rewritten.
- The delivery address is stored on the customer account after a successful
  checkout and offered again as the starting value of the next checkout. It
  is not part of the public user payload.
- The local prescription storage lives outside every public directory of the
  monorepo and is never mounted as a static route.
- `storage/` is currently **not** git-ignored. Add it before any further
  uploads land in the repository.
