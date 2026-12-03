# AGENTS.md - Permanent instructions for Codex

These instructions apply to the whole MediCare+ repository. They are written
for every future Codex session that works on this project.

## Project identity

This is the **MediCare+ Online Pharmacy Ordering System**.

It is a JavaScript (ES modules, no TypeScript) npm workspaces monorepo in
`online-pharmacy/`:

- `apps/react-app` - React 19 + Vite 7 (JavaScript, `.jsx`), the primary storefront.
- `apps/next-app` - Next.js 16 (App Router, JavaScript), the alternative
  storefront on the same design system.
- `apps/backend` - Express 5 + Mongoose 9 + Zod 4 (JavaScript), the JSON API
  and the single authentication authority.
- `packages/shared` - shared constants, types, utilities and the canonical
  design tokens.

The work is delivered in eight modules. The roadmap and the current position
live in `TRACKER.md`.

## Mandatory documentation check

At the beginning of every new development task:

1. Read `TRACKER.md`.
2. Read `PROJECT_CONTEXT.md`.
3. Identify the current module from `TRACKER.md`.
4. Read only the documentation or source files that are relevant to that
   module.

These two files, plus `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`,
`docs/MODULE_PLAN.md` and `docs/PRD.md`, are the primary project context.
Do not rediscover the whole repository with a fresh scan.

If the documentation and the code disagree, the code is the truth: fix the
documentation as part of the task.

## Efficient repository exploration

- Do not run recursive full-project scans unnecessarily. Prefer targeted
  searches (`rg`) and reading only the files the current module touches.
- Do not inspect `node_modules`, `dist`, `.next`, `build`, `out`, `coverage` or
  generated files unless they are specifically needed.
- Do not reopen files whose architecture is already documented in
  `PROJECT_CONTEXT.md` unless a verification is necessary.
- Avoid reinstalling dependencies unless the package configuration changed.
- Do not regenerate working project scaffolding.
- Do not rewrite working modules to implement a new module.
- Never expose environment secrets. Read `.env.example` for variable names and
  never print, log or commit the values of `.env`.

## Module-based development

- Work only on the module that was explicitly requested.
- Preserve every completed module. Modules 1, 2 and 3 are finished and
  verified; Module 4 is in progress and must be continued, never restarted.
- Follow the existing architecture and coding conventions: the service layer
  holds the business rules, the routes stay thin, the validation lives in
  `src/validation`, and the shared vocabulary lives in `packages/shared`.
- Reuse the existing components, services, middleware, types and utilities
  before writing anything new.
- Do not duplicate functionality. If a helper already exists in
  `@medicare/shared` or in the backend services, use it.
- Avoid unnecessary refactoring. A change that is not required by the task is
  out of scope.
- Write comments that explain _why_ something is done, matching the existing
  comment density and tone.

## Design consistency

Preserve the existing MediCare+ design system across React and Next.js.

- The canonical tokens are `packages/shared/design-tokens/tokens.css`.
  `npm run design:tokens` copies them into
  `apps/react-app/src/styles/tokens.css` and `apps/next-app/app/tokens.css`;
  `npm run design:tokens:check` fails on a stale copy.
- Do not change colours, typography, layout, spacing, radii, shadows, motion or
  animation without explicit approval.
- Do not change the component API, the `mc-` CSS class naming or the icon set
  (`lucide-react`) without explicit approval.
- Reuse the existing UI primitives in `apps/react-app/src/components/ui` and the
  layout components in `apps/react-app/src/components/layout`.
- Keep the accessibility rules from `docs/DESIGN_SYSTEM.md`: reduced-motion
  support, visible focus, skip link, labelled controls.

## Security

Never weaken authentication, authorization, CSRF protection, password hashing,
file privacy or validation to make a feature work.

- The API is the only authentication authority. Both front ends use the
  server-managed session in the HTTP-only `mc_session` cookie; the browser
  never stores a token or a password in `localStorage` or `sessionStorage`.
- Every state-changing request carries the CSRF token in the `X-CSRF-Token`
  header, validated against the signed `mc_csrf` cookie.
- Roles (`customer`, `pharmacist`, `admin`) are resolved from the server-side
  session, never from the request body. Use `requireAuth` and `requireRole`.
- Passwords stay bcrypt-hashed (cost 12) and are never returned by the API.
- Prescription documents are private. The storage key is server-generated and
  never leaves the server; documents are streamed through the authenticated
  route with `private, no-store` headers. Keep the upload validation
  (extension, declared MIME type and magic bytes must agree) intact.
- Validate every request body with the existing Zod schemas and validate the
  environment with `envSchema`.
- Never log document content, file names, storage paths or credentials.

## Completion procedure

After completing a module or a significant bug fix:

1. Run the relevant tests and builds:

   ```bash
   npm run lint && npm run test && npm run build
   ```

2. Report the actual results. If something fails or is skipped, say so
   explicitly and record it under **Known Issues** in `TRACKER.md`.
3. Update `TRACKER.md`: the roadmap status, the completed work, the pending
   work, the development log, the known issues and the next action.
4. Update `PROJECT_CONTEXT.md` whenever the architecture or an important
   technical decision changed (new endpoints, new models, new environment
   variables, new conventions).
5. Add a development-log entry to `TRACKER.md` for the change.
6. Update the current module and the next action in `TRACKER.md`.
7. Do not mark a module completed until its required functionality has been
   implemented _and_ verified by a passing test run or build.

## Working rules in this repository

- Keep the repository green. A module that leaves the lint, test or
  build failing is not finished.
- Write plain JavaScript (`.js`, and `.jsx` for React components). The project
  was converted from TypeScript on 2026-12-03 because the team has not learned
  TypeScript yet: do not add `.ts` files, type annotations, `tsconfig` files or
  TypeScript tooling. Validate data at runtime with the Zod schemas instead.
- Do not install dependencies that the task does not need. A new dependency is
  a decision that has to be justified in the development log.
- Do not commit secrets, `.env` files or the contents of `storage/`.
- Keep the README and the `docs/` folder in sync with the code.
- Small, focused commits; no unrelated cleanups in the middle of a feature.

## Important

Documentation must be kept up to date throughout the development. Future
Codex sessions use `TRACKER.md`, `PROJECT_CONTEXT.md` and this file as their
primary project context, so a change that is not documented here is a change
the next session will not know about.
