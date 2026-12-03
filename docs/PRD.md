# MediCare+ — Product Requirements Document

## 1. Summary

MediCare+ is a consumer online pharmacy: a single place to buy prescription
medicines, wellness products and everyday healthcare essentials, with a
pharmacist in the loop and delivery to the customer's door.

## 2. Goals

1. **Trust first** — every order is dispensed by a licensed pharmacist and the
   interface communicates licensing, genuine products and safe handling.
2. **Fast to shop** — a customer can find a medicine, understand the price and
   start an order in under a minute.
3. **Accessible to everyone** — WCAG 2.1 AA contrast, keyboard operable
   navigation, reduced-motion support and a responsive layout from 320px up.
4. **Two front ends, one design** — the React and Next.js applications share
   one design system so feature parity is cheap to maintain.
5. **A safe, honest backend** — validated configuration, hardened HTTP
   headers, accurate health reporting and no credentials in logs or responses.

## 3. Personas

| Persona         | Needs                                                                 |
| --------------- | --------------------------------------------------------------------- |
| Chronic patient | Repeat orders, reminders, unambiguous dosage and interaction warnings |
| Family shopper  | Everyday medicines, baby care and first aid for the whole household   |
| Wellness buyer  | Vitamins, supplements and devices with transparent pricing            |
| Pharmacist      | Clear prescription queues and an auditable order history              |

## 4. Scope by module

### Module 1 — Foundation (this repository)

- Monorepo, tooling, linting, formatting, type checking and tests.
- MediCare+ design system (tokens, motion, accessibility rules) applied to a
  complete React storefront and a minimal Next.js page.
- Express API skeleton with Zod environment validation, Helmet, configurable
  CORS, development request logging, centralised error handling, not-found
  middleware and health endpoints.

### Module 2 — Medicine catalogue

- Category and product collections in MongoDB (Mongoose models).
- `GET /api/categories`, `GET /api/products` (filter by category, search by
  name/brand, pagination) and `GET /api/products/:id`.
- Storefront search wired to the API with loading, empty and error states.

### Module 3 — Accounts and authentication

- Registration, login, refresh-token rotation and logout.
- Password hashing (argon2/bcrypt), rate limiting and account verification.
- Roles: `customer`, `pharmacist`, `admin`.

### Module 4 — Prescriptions

- Prescription upload with file storage, validation and pharmacist review
  workflow.
- Prescription status timeline visible to the customer.

### Module 5 — Cart and checkout

- Server-side cart with price snapshots, stock checks and coupon support.
- Address book, delivery slot selection and checkout summary.

### Module 6 — Payments and orders

- Payment provider integration (Razorpay/Stripe) with webhook handling,
  idempotency and refund flow.
- Order history and invoice generation.

### Module 7 — Delivery tracking

- Shipment status updates, tracking timeline and delivery notifications.

### Module 8 — Admin and pharmacist console

- Inventory management, order fulfilment, prescription queue and reporting.

## 5. Non-functional requirements

| Area          | Requirement                                                              |
| ------------- | ------------------------------------------------------------------------ |
| Performance   | Storefront LCP under 2.5s on a mid-range mobile connection               |
| Accessibility | WCAG 2.1 AA; full keyboard operation; `prefers-reduced-motion` respected |
| Security      | Helmet headers, strict CORS allow-list, no secrets in code or logs       |
| Reliability   | Health endpoints reflect real state; the API degrades instead of lying   |
| Data          | MongoDB via Mongoose with schema validation and indexes                  |
| Quality       | ESLint + Prettier + Vitest in CI (plain JavaScript, Zod at runtime)      |

## 6. Out of scope for Module 1

Real catalogue APIs, registration/login, authorisation, prescription upload,
cart, checkout, payments, orders, delivery tracking, admin and pharmacist
workflows. Buttons for those journeys are present but explicitly marked as
future functionality — no journey pretends to complete a transaction.

## 7. Success criteria for Module 1

- `npm install`, `npm run lint`, `npm run test` and
  `npm run build` all succeed from a clean checkout.
- The React storefront renders a complete, responsive homepage with the
  MediCare+ design system.
- The Next.js application installs and builds with the same tokens.
- The API answers `GET /api/health` and `GET /api/health/db` truthfully,
  including when MongoDB is not connected.
