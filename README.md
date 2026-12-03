# MediCare+ — Online Pharmacy Ordering System

[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=github-actions&logoColor=white)](.github/workflows/ci.yml)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES_Modules-F7DF1E?logo=javascript&logoColor=black)](package.json)
[![Next.js](https://img.shields.io/badge/Next.js-16%20App%20Router-000000?logo=next.js&logoColor=white)](apps/next-app)
[![React](https://img.shields.io/badge/React-19%20%2B%20Vite%207-61DAFB?logo=react&logoColor=black)](apps/react-app)

## Live Deployments

| Application                                    | Hosting | Live URL                                    |
| ---------------------------------------------- | ------- | ------------------------------------------- |
| **Next.js Storefront** (App Router + SSR)      | Vercel  | https://medicare-nextjs-tan.vercel.app/     |
| **React Storefront** (Vite SPA)                | Vercel  | https://medicare-react-chi.vercel.app/      |
| **Express REST API** (Backend + MongoDB Atlas) | Render  | Configured via [`render.yaml`](render.yaml) |

---

## About MediCare+

**MediCare+** is a full-stack, role-governed **Online Pharmacy Ordering System** built as a JavaScript (ES modules) **npm workspaces monorepo**. Customers browse a categorised medicine catalogue, upload digital prescriptions for clinical review by licensed pharmacists, place orders via **Cash on Delivery** or **Razorpay (Test Mode)**, and track deliveries from order placement through invoice generation.

The Express + MongoDB backend serves as the **single authority** for authentication, session management, catalogue pricing, stock reservations, and prescription privacy across both the **Next.js 16** and **React 19** storefronts.

### Monorepo Workspaces

| Workspace                            | Stack                              | Purpose                                                                       |
| ------------------------------------ | ---------------------------------- | ----------------------------------------------------------------------------- |
| [`apps/next-app`](apps/next-app)     | Next.js 16 (App Router) + React 19 | SSR storefront with cookie-forwarded server guards and `/api/*` rewrite proxy |
| [`apps/react-app`](apps/react-app)   | React 19 + Vite 7                  | Single-page storefront with hash routing on the identical design system       |
| [`apps/backend`](apps/backend)       | Express 5 + Mongoose 9 + Zod 4     | REST JSON API, authentication authority, file storage & Razorpay verification |
| [`packages/shared`](packages/shared) | JavaScript                         | Shared constants, validators, API route maps, and design tokens               |

---

## Core Features by Role

### Customer

- Browse medicines by category, live debounced search with suggestions, availability (`In stock only`), and price/name sorting.
- Upload prescriptions (`.pdf`, `.jpg`, `.png`) validated by extension, declared MIME type, and binary magic bytes; track review status and securely view uploaded documents.
- Manage a persistent server-side shopping cart with live header badge updates and inventory-capped quantities.
- Complete checkout with server-recalculated totals, approved-prescription verification, `Idempotency-Key` duplicate protection, atomic stock reservation, **Cash on Delivery**, and **Razorpay Test Mode** online payment.
- View order confirmation, track status across an 8-stage operational delivery timeline, cancel eligible orders with automatic stock restoration, and open printable HTML tax invoices.

### Pharmacist (`/pharmacist`)

- Dedicated clinical workstation separated strictly from Customer and Admin permissions.
- Inspect the pending prescription review queue, stream private patient prescription documents, and approve or reject with clinical remarks (`reviewedBy` derived server-side from the session).
- Process pharmacy fulfilment stages (`placed` → `confirmed` → `processing` → `ready_for_dispatch`).

### Administrator (`/admin`)

- Real-time database-backed KPI metrics (customers, pharmacists, active & low-stock medicines, orders, pending prescriptions).
- User directory with search, role/status filters, account activation toggles, and secure in-app pharmacist account provisioning.
- Catalogue and inventory CRUD (pricing with `MRP >= price` validation, stock adjustments, low-stock badges, active toggles).
- Operational order management and revenue analytics separating **paid online revenue** from **unpaid COD revenue**.

---

## Security & Engineering Highlights

- **HTTP-Only Cookie Sessions:** Session tokens are generated server-side and stored solely as **SHA-256 hashes** in MongoDB; the browser receives only an HTTP-only `mc_session` cookie (never stored in `localStorage`).
- **Signed CSRF Protection:** Every state-changing request (`POST`, `PATCH`, `DELETE`) validates the `X-CSRF-Token` header against the HMAC-signed `mc_csrf` cookie.
- **Strict RBAC Separation:** `requireAuth` and `requireRole` enforce role boundaries on every route. Admins cannot approve/reject prescriptions (`canReviewPrescriptions` returns `false` for admins), and public registration always assigns `customer`.
- **Private Prescription Storage:** Uploaded prescriptions use server-generated keys stored off the web root (`local` disk or private **S3**) and stream only to authorized owners/pharmacists with `Cache-Control: private, no-store`.
- **Atomic Inventory & Payment Verification:** Stock deductions use conditional updates (`stock: { $gte: quantity }`), and Razorpay payments verify HMAC-SHA256 signatures, order currency/amount, customer ownership, and unique `paymentReference` before creating an order.

---

## Prerequisites

- **Node.js 20.19+** (Node 22 LTS recommended)
- **npm 10+**
- **MongoDB 6+** running locally or a **MongoDB Atlas** cluster

## Local Setup

```bash
git clone https://github.com/Bloatyy/MediCare.git
cd MediCare
npm install
```

`npm install` automatically syncs the shared design tokens (`npm run design:tokens`) into both frontends and compiles `@medicare/shared`.

### Environment Variables

```bash
cp .env.example .env
```

| Variable                                                                | Required        | Default                                                             | Description                                                       |
| ----------------------------------------------------------------------- | --------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `NODE_ENV`                                                              | no              | `development`                                                       | `development`, `test`, or `production`                            |
| `PORT`                                                                  | no              | `4000`                                                              | Port the Express API listens on                                   |
| `DATABASE_URL`                                                          | no              | _empty_                                                             | MongoDB connection URI (`mongodb://` or `mongodb+srv://`)         |
| `CORS_ORIGINS`                                                          | no              | `http://localhost:5173,http://localhost:3000,http://localhost:4173` | Comma-separated allowed browser origins                           |
| `SESSION_SECRET`                                                        | in production   | _empty_                                                             | CSRF signing secret (32+ chars)                                   |
| `SESSION_TTL_HOURS`                                                     | no              | `24`                                                                | Session lifetime in hours                                         |
| `COOKIE_SECURE`                                                         | no              | `auto`                                                              | `auto`, `true`, or `false`                                        |
| `COOKIE_SAMESITE`                                                       | no              | `lax`                                                               | `lax`, `strict`, or `none`                                        |
| `COOKIE_DOMAIN`                                                         | no              | _empty_                                                             | Optional cookie domain                                            |
| `PRESCRIPTION_STORAGE_DRIVER`                                           | no              | `local`                                                             | `local` or `s3`                                                   |
| `S3_BUCKET` / `S3_REGION` / `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | for `s3` driver | _empty_                                                             | Private S3-compatible object storage configuration                |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`                               | optional        | _empty_                                                             | Razorpay credentials (`rzp_test_...` enforced outside production) |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD`                         | bootstrap only  | _empty_                                                             | Initial administrator credentials for `admin:create`              |

### Seeding Catalogue & Creating Staff Accounts

1. **Seed the 63 medicines & photos:**
   ```bash
   npm run seed --workspace @medicare/backend
   ```
   _(Pass `-- --allow-production` when targeting a `NODE_ENV=production` database.)_
2. **Bootstrap the first Administrator (12+ character password with a letter and digit):**
   ```powershell
   $env:ADMIN_NAME="ADMIN"; $env:ADMIN_EMAIL="admin@medicare.test"; $env:ADMIN_PASSWORD="Admin@123456"
   npm run admin:create --workspace @medicare/backend
   ```
3. **Create a Customer or Pharmacist via CLI (or sign up in-app):**
   ```powershell
   $env:MEDICARE_USER_PASSWORD='Password@123!'
   npm run user:create --workspace @medicare/backend -- --email pharmacist@medicare.test --role pharmacist --name "Demo Pharmacist"
   ```

---

## Development & Verification Scripts

| Command                 | Description                                                                   |
| ----------------------- | ----------------------------------------------------------------------------- |
| `npm run dev`           | Run React (`:5173`), Next.js (`:3000`), and Express API (`:4000`) in parallel |
| `npm run dev:next`      | Next.js dev server (`http://localhost:3000`)                                  |
| `npm run dev:react`     | React + Vite dev server (`http://localhost:5173`)                             |
| `npm run dev:backend`   | Express API dev server (`http://localhost:4000`)                              |
| `npm run build`         | Sync design tokens and build `shared`, `react-app`, `next-app`, and `backend` |
| `npm run lint`          | Run ESLint across all workspaces                                              |
| `npm run test`          | Run Vitest suites across `backend`, `react-app`, and `shared`                 |
| `npm run design:tokens` | Sync canonical CSS tokens/stylesheets from `packages/shared/design-tokens`    |

Run backend integration tests against a local MongoDB test database:

```powershell
$env:MONGODB_TEST_URI="mongodb://127.0.0.1:27017/medicare-plus-test"; npm run test
```

---

## API Overview

All endpoints live under `/api` and return a consistent envelope (`{ success, data, meta }` or `{ success: false, error: { code, message } }`).

| Group               | Endpoints                                                                                                                                                                                                                                                                                                |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Health**          | `GET /api/health`, `GET /api/health/db`                                                                                                                                                                                                                                                                  |
| **Catalogue**       | `GET /api/medicines`, `GET /api/medicines/categories`, `GET /api/medicines/slug/:slug`                                                                                                                                                                                                                   |
| **Auth & Profile**  | `GET /api/auth/csrf`, `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET /api/users/me`, `PATCH /api/users/me`                                                                                                                                         |
| **Prescriptions**   | `POST /api/prescriptions`, `GET /api/prescriptions/me`, `GET /api/prescriptions/:id`, `GET /api/prescriptions/:id/file`                                                                                                                                                                                  |
| **Pharmacist**      | `GET /api/pharmacist/overview`, `GET /api/pharmacist/prescriptions`, `GET /api/pharmacist/prescriptions/:id`, `PATCH /api/pharmacist/prescriptions/:id/review`                                                                                                                                           |
| **Cart & Checkout** | `GET/POST/DELETE /api/cart`, `POST /api/cart/items`, `PATCH/DELETE /api/cart/items/:medicineId`, `GET /api/checkout/summary`, `POST /api/checkout/razorpay/order`, `POST /api/checkout`                                                                                                                  |
| **Orders & Staff**  | `GET /api/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/cancel`, `GET /api/orders/:id/invoice`, `GET /api/staff/orders`, `GET /api/staff/orders/:id`, `PATCH /api/staff/orders/:id/status`                                                                                                       |
| **Admin**           | `GET /api/admin/overview`, `GET /api/admin/users`, `POST /api/admin/users/pharmacist`, `PATCH /api/admin/users/:id/status`, `GET/POST /api/admin/medicines`, `PATCH /api/admin/medicines/:id`, `PATCH /api/admin/medicines/:id/status`, `PATCH /api/admin/medicines/:id/stock`, `GET /api/admin/reports` |

---

## Deployment Architecture (Vercel + Render)

- **Backend API (Render — [`render.yaml`](render.yaml)):** Deployed as a Node Web Service connecting to MongoDB Atlas, with `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`, `CORS_ORIGINS` set to both Vercel domains, and `trust proxy` enabled in Express.
- **Next.js Storefront (Vercel — [`apps/next-app/vercel.json`](apps/next-app/vercel.json)):** Built with Root Directory `apps/next-app`, `API_BASE_URL` pointing to the Render service, and `NEXT_PUBLIC_API_BASE_URL=/api` using [`next.config.mjs`](apps/next-app/next.config.mjs) rewrites so session cookies remain first-party for SSR routes.
- **React Storefront (Vercel — [`apps/react-app/vercel.json`](apps/react-app/vercel.json)):** Built with Root Directory `apps/react-app` and `VITE_API_BASE_URL` pointing to the Render API.

---

## Project Structure

```text
MediCare/
├── apps/
│   ├── next-app/           # Next.js 16 App Router storefront (+ public medicine images & vercel.json)
│   ├── react-app/          # React 19 + Vite storefront (+ public medicine images & vercel.json)
│   └── backend/            # Express 5 + Mongoose REST API, services, models, seed & integration tests
├── packages/
│   └── shared/             # Shared JavaScript constants, validators, and design tokens
├── docs/                   # PRD, architecture, design system, and module specs
├── scripts/                # Design token synchronization tooling
├── .github/workflows/      # GitHub Actions CI pipeline
├── render.yaml             # Render Web Service blueprint
├── .env.example            # Placeholder environment variables
└── README.md
```

## Further Reading

- [`docs/PRD.md`](docs/PRD.md) — Product goals and requirements
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Monorepo architecture overview
- [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) — Design tokens, motion, and accessibility guidelines
- [`PROJECT_CONTEXT.md`](PROJECT_CONTEXT.md) — Detailed technical context across modules
- [`TRACKER.md`](TRACKER.md) — Module progress, development log, and known limitations
