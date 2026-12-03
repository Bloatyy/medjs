# MediCare+ — Architecture

## 1. Monorepo layout

```
online-pharmacy/
├── apps/
│   ├── react-app/          @medicare/react-app
│   ├── next-app/           @medicare/next-app
│   └── backend/            @medicare/backend
├── packages/
│   └── shared/             @medicare/shared
├── docs/
└── scripts/                Repository level tooling
```

npm workspaces (`apps/*`, `packages/*`) hoist dependencies to a single root
`node_modules`. Each workspace keeps its own `package.json` and
tooling so it can be developed, tested and deployed on its own.

The whole repository is plain JavaScript using ES modules (`"type": "module"`);
there is no TypeScript and no compile step for the server-side code:

| Workspace | How it runs                                                            |
| --------- | ---------------------------------------------------------------------- |
| shared    | Imported straight from `src/` (relative imports end in `.js`)          |
| backend   | Run directly with `node src/server.js` (relative imports end in `.js`) |
| react-app | `.jsx` components bundled by Vite                                      |
| next-app  | `.jsx` components compiled by Next.js                                  |

## 2. Dependency direction

```
packages/shared  <──  apps/backend
      │
      └──────────────  apps/react-app

apps/next-app  (design tokens only — no shared runtime imports)
```

`@medicare/shared` only contains framework independent code: constants, API
response types, formatting helpers and validation helpers. React components are
deliberately **not** shared — the two front ends are separate applications
that reproduce the same design, not one codebase rendered by two frameworks.

## 3. Front ends

### apps/react-app (React + Vite)

```
src/
├── components/
│   ├── layout/      Container, Section, Header, Footer
│   ├── ui/          Button, Badge, Logo, SectionHeading
│   ├── home/        Hero, CategoryGrid, ProductCard, FeaturedProducts, …
│   └── product/     ProductVisual (SVG placeholder artwork)
├── data/            Placeholder catalogue data
├── hooks/           useScrollReveal, usePrefersReducedMotion
├── pages/           HomePage
├── services/        apiClient (fetch wrapper), catalog (placeholder service)
├── styles/          tokens, base, components, sections, animations
└── test/            Vitest setup + storefront tests
```

The styles are layered: `tokens.css` (design tokens) → `base.css` (reset and
layout primitives) → `components.css` (buttons, badges, forms) →
`sections.css` (page sections) → `animations.css` (motion). The layering keeps
the cascade predictable without a CSS-in-JS runtime.

### apps/next-app (Next.js App Router)

The App Router application uses the same tokens and the same class naming
conventions. It is intentionally minimal in Module 1 — the full feature
parity port is scheduled for Module 2 (see MODULE_PLAN.md). Keeping it small
proves the toolchain, the token pipeline and the build without duplicating the
whole storefront twice.

## 4. Backend

```
src/
├── app.js            createApp() — Express wiring (no port binding)
├── server.js         start() — listens, connects MongoDB, handles signals
├── config/
│   ├── env.js        Zod schema, parseEnv(), cached getEnv()
│   └── database.js   Mongoose connect/disconnect + connection status
├── middleware/       requestLogger, notFound, errorHandler
├── routes/           index.js → health.routes.js
├── utils/            ApiError, asyncHandler
└── tests/            Supertest + Vitest
```

**Application vs. server.** `createApp()` returns a configured Express
application without binding a port, so tests can drive it in-process through
Supertest. `server.js` is the only place that listens, connects to MongoDB and
registers shutdown handlers.

**Environment handling.** `parseEnv()` validates a source object with Zod and
throws a readable, aggregated error. `getEnv()` caches the result so the
process parses configuration once. `DATABASE_URL` is optional but strictly
validated when present; the API starts without a database and reports the
truthful state instead of pretending to be connected.

**Request pipeline.**

```
helmet → cors → json/urlencoded parsers → request logger (dev) →
/api routes → not-found → error handler
```

Every response uses the shared envelope (`success`, `data`, `meta`). Errors
are translated by the central error handler into
`{ success: false, error: { code, message } }` with a matching HTTP status.
`ApiError` carries an explicit status code and machine readable code;
validation failures from Zod become `400 VALIDATION_ERROR`.

**Database health.** `GET /api/health/db` reads the live
`mongoose.connection.readyState`. It reports `connected: true` only when the
driver state is `1`, otherwise it answers `503` with
`DATABASE_UNAVAILABLE`. Only the host and database name are exposed — the
password is masked by `redactConnectionString()` from the shared package.

## 5. Authentication (Module 3)

The Express API is the **single authentication authority**. Both front ends
call the same routes, share the same session cookie and never keep a user
database of their own.

### 5.1 Session strategy

Server-managed sessions in a database-backed, HTTP-only cookie:

1. `POST /api/auth/login` verifies the bcrypt hash and creates a session
   document with 32 cryptographically random bytes.
2. Only the **SHA-256 hash** of the token is written to MongoDB
   (`auth_sessions.tokenHash`). The raw token goes into the `mc_session`
   cookie and is never returned by an endpoint.
3. Every protected request resolves the cookie to a session document and then
   to the account. The identity and the role therefore always come from the
   server, never from the browser.
4. `POST /api/auth/logout` deletes the session document, so the cookie is
   worthless even if it is copied.
5. A TTL index (`expiresAt`) removes expired sessions in MongoDB itself —
   no background job is required. The cookie lifetime and the session
   lifetime share `SESSION_TTL_HOURS`.

### 5.2 Cookies, CORS and deployment

| Cookie       | HTTP-only | Purpose                                         |
| ------------ | --------- | ----------------------------------------------- |
| `mc_session` | yes       | The session token; never readable by JavaScript |
| `mc_csrf`    | no        | The signed CSRF token; read by the front ends   |

- `Secure` is set in production (`COOKIE_SECURE=auto` by default).
- `SameSite=Lax` is the default. It works when the front ends sit on
  another **origin** of the same site (`localhost:5173`, `localhost:3000`,
  `localhost:4173`).
  Cross-site deployments need `COOKIE_SAMESITE=none` together with
  `COOKIE_SECURE=true` and HTTPS.
- The API answers with `Access-Control-Allow-Credentials: true` and an
  explicit origin list (`CORS_ORIGINS`). A wildcard origin is never
  combined with credentials. The default list is derived from
  `LOCAL_FRONTEND_ORIGINS` in the shared package, so it always covers every
  local front end, including the preview server that serves the production
  build of the React storefront.
- The browser always calls the API directly and sends `credentials:
'include'`. `COOKIE_DOMAIN` is only needed when the API and the front
  ends live on different hosts of the same domain and the server side of a
  front end has to read the session cookie.
- `API_PREFIX` (`/api`) is a shared constant. The clients build their
  URLs with `buildApiUrl()`, which adds the prefix exactly once whether the
  configured base URL points at the origin or already contains `/api`.

### 5.3 CSRF protection

SameSite alone does not remove every CSRF risk, so state-changing requests
(`register`, `login`, `logout`, `PATCH /api/users/me`) additionally
require a token:

1. The front ends call `GET /api/auth/csrf`. The API answers with a random
   nonce plus an HMAC-SHA256 signature (`SESSION_SECRET`) and sets the
   `mc_csrf` cookie.
2. The front ends send the same value in the `X-CSRF-Token` header.
3. The API verifies the signature of the cookie and compares the header with
   the cookie in constant time.

A cross-site attacker can make the browser send the cookie but can never read
it, so it can never produce the header value. The signature additionally
rejects a cookie that was injected from outside. A rejected token is
refreshed once and the request is repeated by the client.

### 5.4 Data model

```
users
  name          String   2–80 characters
  email         String   normalised to lower case, unique index
  passwordHash  String   bcrypt hash, never selected by default
  phone         String?  optional
  role          String   customer | pharmacist | admin
  isActive      Boolean  inactive accounts can never authenticate
  createdAt / updatedAt

auth_sessions
  userId        ObjectId  reference to a user
  tokenHash     String    SHA-256 hash of the session token, unique
  expiresAt     Date      TTL index removes the document
  lastUsedAt    Date
  userAgent / ip         optional client metadata
```

### 5.5 Authorization

- `requireAuth` resolves the session and attaches the public user to the
  request. A missing session is a 401, an expired one also clears the cookie.
- `requireRole(...roles)` compares the **server side** role. It answers 403
  for a role that is not allowed — a customer receives 403 on
  `GET /api/admin/users`, a pharmacist as well.
- Public registration always creates a `customer`. The registration schema
  is strict, so a `role`, a `passwordHash` or an `isActive` field in the
  request body is rejected instead of being ignored.
- `PATCH /api/users/me` only accepts `name` and `phone`. The strict
  schema rejects any attempt to change the role, the password hash, the
  account status or the id.
- Failed logins always answer with the same generic message, so the API
  never reveals which email addresses are registered.

## 6. Design token pipeline

```
packages/shared/design-tokens/tokens.css   (canonical)
        │  npm run design:tokens
        ├── apps/react-app/src/styles/tokens.css
        └── apps/next-app/app/tokens.css
```

`scripts/sync-design-tokens.mjs` copies the canonical file and stamps each
copy with a "generated file" banner. `--check` mode fails when a copy is
stale, which makes it usable as a CI guard. Copying (instead of importing
across package boundaries) keeps both bundlers free of cross-package CSS
resolution quirks.

## 7. Tooling

- **ESLint 9** flat config at the repository root with the recommended
  JavaScript rules; React rules are scoped to the React app, Next.js rules to
  the Next app, and accessibility rules to both front ends.
- **Prettier 3** formats every file (`npm run format` / `npm run format:check`).
- **Vitest 4** runs the unit and integration suites; the React app uses the
  `jsdom` environment with Testing Library, the API uses Supertest.
- **Vite 7** bundles the React app; **Next.js 16** (Turbopack) builds the
  alternative front end.

## 8. Runtime flow

```
browser --> React app (Vite)   --+
                               +--> Express API /api/* --> MongoDB (Mongoose)
browser --> Next app (Next.js) --+         (sessions, users, catalogue)
```

Both front ends read the catalogue and the session from the Express API. The
`apiClient()` in `apps/react-app/src/services` and the
`apiRequest()` in `apps/next-app/lib` add the shared `/api` prefix to
every route. The session travels in the `mc_session` cookie, the CSRF token
in the `mc_csrf` cookie plus the `X-CSRF-Token` header.

## 9. Deployment shape

Each workspace builds to a self-contained artefact:

- `apps/react-app` → static files (`dist/`) for any CDN or static host.
- `apps/next-app` → `next build` output (`.next/`) for a Node server.
- `apps/backend` → `node src/server.js` (no build step), configured entirely through
  environment variables.

Environment variables are injected at runtime; no secrets live in the image or
the repository.
