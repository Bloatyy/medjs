# MediCare+ — Design System

The MediCare+ design system is defined by CSS custom properties in a single
canonical file:

```
packages/shared/design-tokens/tokens.css
```

`npm run design:tokens` copies it into both front ends, so the React and
Next.js applications share exactly the same values.

## 1. Design principles

1. **Calm and clinical** — white and very light mint surfaces, one medical
   green accent, dark navy text. No loud gradients or saturated fills.
2. **Generous whitespace** — sections use a fluid vertical rhythm, cards
   breathe, and content is never crowded.
3. **Rounded and soft** — generous radii (10–28px) and low-contrast shadows
   instead of hard borders.
4. **Accessible by default** — visible focus rings, semantic landmarks,
   labelled controls, and support for `prefers-reduced-motion`.

## 2. Colour

### Brand palette

The brand is **medical blue** (changed from green on 2026-11-27 at the
owner's request). The scale is named `brand` / `tint` rather than after a
colour, so a future palette change keeps accurate token names. Green
survives only as the `success` scale, so "in stock" and confirmations are
never confused with the brand colour.

| Token                         | Value          | Usage                                    |
| ----------------------------- | -------------- | ---------------------------------------- |
| `--mc-brand-50`               | `#eef5ff`      | Primary soft backgrounds                 |
| `--mc-brand-100`              | `#d9e8ff`      | Primary soft borders, highlights         |
| `--mc-brand-200`              | `#bcd6fe`      | Hover borders, decorative rings          |
| `--mc-brand-300`              | `#8ebcfb`      | Decorative accents, footer link hover    |
| `--mc-brand-400`              | `#4f95f2`      | Gradient start                           |
| `--mc-brand-500`              | `#1f6feb`      | **Primary** — buttons, links, icons      |
| `--mc-brand-600`              | `#1659c9`      | Primary hover, eyebrows                  |
| `--mc-brand-700`              | `#1447a3`      | Primary active, text on soft backgrounds |
| `--mc-brand-800`              | `#123a80`      | Gradient end, dark blue surfaces         |
| `--mc-brand-rgb`              | `31, 111, 235` | `rgba(var(--mc-brand-rgb), a)` shadows   |
| `--mc-tint-50`                | `#f3f7fd`      | Section background (subtle)              |
| `--mc-tint-100`               | `#e8f0fb`      | Soft panels                              |
| `--mc-cyan-400`               | `#22c3d6`      | Secondary accent (gradient text)         |
| `--mc-success-50/100/500/700` | green          | "In stock", success alerts only          |
| `--mc-navy-900`               | `#0f2137`      | **Text** — headings and body copy        |
| `--mc-navy-800`               | `#16293f`      | Dark surfaces                            |
| `--mc-navy-700`               | `#26384d`      | Dark surfaces (raised)                   |
| `--mc-slate-600`              | `#5c6b7d`      | Muted body text                          |
| `--mc-slate-500`              | `#7b8797`      | Subtle text                              |
| `--mc-slate-300`              | `#d8e0e8`      | Strong borders                           |
| `--mc-slate-200`              | `#e8eef3`      | Default borders                          |
| `--mc-slate-100`              | `#f1f5f9`      | Muted section background                 |
| `--mc-white`                  | `#ffffff`      | Page background, surfaces                |
| `--mc-amber-400`              | `#f6b93b`      | Rating stars                             |
| `--mc-rose-500`               | `#e2547d`      | Discounts, cart badge                    |

### Semantic aliases

`--mc-bg`, `--mc-bg-subtle`, `--mc-bg-muted`, `--mc-surface`,
`--mc-border`, `--mc-border-strong`, `--mc-text`, `--mc-text-heading`,
`--mc-text-muted`, `--mc-text-subtle`, `--mc-primary`,
`--mc-primary-hover`, `--mc-primary-soft`, `--mc-on-primary`,
`--mc-danger`, `--mc-focus-ring`.

Components only use semantic aliases, so a palette change never requires
touching a component.

## 3. Typography

| Token               | Value                                                          |
| ------------------- | -------------------------------------------------------------- |
| `--mc-font-sans`    | `Inter, "Segoe UI", system-ui, -apple-system, …` (UI and body) |
| `--mc-font-display` | `Sora, Inter, "Segoe UI", …` (headings and the wordmark)       |
| `--mc-font-mono`    | `ui-monospace, "Cascadia Mono", …`                             |

Type scale (rem based, root 16px): `--mc-text-xs` 0.75 → `--mc-text-sm` 0.875 →
`--mc-text-base` 1 → `--mc-text-lg` 1.125 → `--mc-text-xl` 1.25 →
`--mc-text-2xl` 1.5 → `--mc-text-3xl` 1.875 → `--mc-text-4xl` 2.25 →
`--mc-text-5xl` 2.75 → `--mc-text-6xl` 3.5.

Line heights: `--mc-leading-tight` 1.15 (headings), `--mc-leading-snug` 1.35,
`--mc-leading-normal` 1.6 (body), `--mc-leading-relaxed` 1.75.

Display sizes use `clamp()` so hero and section headings scale fluidly
between mobile and desktop without media-query jumps.

## 4. Spacing, radii, elevation

Spacing follows a 4px scale: `--mc-space-1` (4px) … `--mc-space-32` (128px),
including the half steps `--mc-space-2` … `--mc-space-6`.

| Token              | Value | Typical use                   |
| ------------------ | ----- | ----------------------------- |
| `--mc-radius-xs`   | 6px   | Focus ring corner             |
| `--mc-radius-sm`   | 10px  | Small controls                |
| `--mc-radius-md`   | 14px  | Icon tiles                    |
| `--mc-radius-lg`   | 20px  | Cards                         |
| `--mc-radius-xl`   | 28px  | Hero card, stats band         |
| `--mc-radius-pill` | 999px | Buttons, badges, search field |

Shadows are navy-tinted and soft: `--mc-shadow-xs` … `--mc-shadow-lg`, plus
`--mc-shadow-primary` for elevated primary buttons and `--mc-shadow-focus`
for focus states.

## 5. Layout

| Token                   | Value                        |
| ----------------------- | ---------------------------- |
| `--mc-container`        | 1200px (max width)           |
| `--mc-container-narrow` | 960px                        |
| `--mc-gutter`           | `clamp(1rem, 4vw, 2.5rem)`   |
| `--mc-section-y`        | `clamp(3.5rem, 8vw, 6.5rem)` |
| `--mc-header-height`    | 72px                         |

### Breakpoints

| Breakpoint | Behaviour                                                                 |
| ---------- | ------------------------------------------------------------------------- |
| ≥ 1025px   | Full layout — two column hero, horizontal navigation, four footer columns |
| 768–1024px | Hero stacks (artwork first), footer becomes two columns                   |
| 641–900px  | Navigation collapses into the mobile menu, search moves to its own row    |
| ≤ 640px    | Single column throughout, footer stacks, secondary announcement hidden    |

## 6. Motion

| Token                  | Value                            |
| ---------------------- | -------------------------------- |
| `--mc-duration-fast`   | 120ms                            |
| `--mc-duration-base`   | 200ms (hover, focus)             |
| `--mc-duration-slow`   | 320ms                            |
| `--mc-duration-slower` | 520ms (entrance, reveal)         |
| `--mc-ease-out`        | `cubic-bezier(0.22, 1, 0.36, 1)` |
| `--mc-ease-in-out`     | `cubic-bezier(0.65, 0, 0.35, 1)` |

**Entrance animations.** `.mc-animate` fades and lifts content on first
paint; `.mc-animate--1` … `.mc-animate--5` stagger the delay by 80ms for a
gentle sequence.

**Scroll reveal.** Elements marked `data-reveal` start translated down and
faded; `useScrollReveal()` observes them with an IntersectionObserver and
adds `.is-visible` when they enter the viewport. Each element can set its own
`transitionDelay` for a staggered grid.

**Hover.** Cards lift 4–6px and deepen their shadow; buttons lift 2px; icons
tint towards the primary green. All transitions use the duration and easing
tokens, never ad-hoc values.

**Reduced motion.** A single `prefers-reduced-motion: reduce` block disables
animations and transitions, removes the reveal offset and switches
`scroll-behavior` to `auto`. `usePrefersReducedMotion()` additionally
reveals scroll content immediately for users who ask for it.

## 7. Component conventions

- Class names are `mc-` prefixed and follow a block–element–modifier shape:
  `.mc-btn` (block), `.mc-btn__icon` (element), `.mc-btn--primary`
  (modifier).
- Layout primitives live in `components/layout/`: `Container` and `Section`.
- `Button` and `ButtonLink` share `buttonClassName()` so anchors and
  buttons are visually identical.
- Icons come from `lucide-react` and are always decorative
  (`aria-hidden="true"`) — the meaning is carried by the adjacent text.
- Illustrations are inline SVG built from tokens, so no image assets or
  external image APIs are required.

## 8. Accessibility rules

1. Every interactive element has an accessible name; icon-only buttons carry
   an `aria-label`.
2. A skip link jumps to `#main-content`.
3. Focus is visible: `:focus-visible` uses a 3px green ring with a 2px offset.
4. Colour is never the only signal — badges include text, ratings include a
   numeric value.
5. Landmarks: `header`, `nav` (labelled), `main`, `footer`.
6. Form controls have real `<label>` elements (visually hidden where needed).
7. Body text uses `--mc-text` (`#0f2137`) on white — a contrast ratio well
   above 7:1; muted text uses `--mc-slate-600` (`#5c6b7d`), above 4.5:1.

## 9. Changing the design system

1. Edit `packages/shared/design-tokens/tokens.css` (variables) or
   `packages/shared/design-tokens/experience.css` (the shared refinement
   layer: layered shadows `--mc-shadow-card*`, `--mc-ease-spring`, the logo
   emblem, header states, toasts, checkout steps, quick actions).
2. Run `npm run design:tokens` to refresh both front ends.

The logo is an inline SVG emblem (capsule crossed by the medical plus on the
green gradient tile) defined in `react-app/src/components/ui/Logo.jsx` and
`next-app/components/Logo.jsx`; the favicons reuse the same paths. Change
all four together. 3. Run `npm run lint`, `npm run test` and
`npm run build`. 4. In CI, run `npm run design:tokens:check` to catch stale copies.

Details that still need to be matched against the original MediCare+ reference
design (exact imagery, photography and copy) are listed in
[MODULE_PLAN.md](MODULE_PLAN.md) — no reference screenshot was available in
this workspace, so the system was created clean and deliberately tokenised.
