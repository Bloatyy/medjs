

/**
 * Lightweight SVG illustration used as a product placeholder.
 * Real product photography is intentionally out of scope for Module 1 — the
 * illustrations are drawn entirely with code so no image assets are needed.
 */
export function ProductVisual({ type, title }) {
  return (
    <svg className="mc-product-visual" viewBox="0 0 200 150" role="img" aria-label={title}>
      {type === 'bottle' ? (
        <>
          <rect x="74" y="18" width="52" height="18" rx="6" fill="var(--mc-brand-700)" />
          <path
            d="M68 38h64a10 10 0 0 1 10 10v66a14 14 0 0 1-14 14H72a14 14 0 0 1-14-14V48a10 10 0 0 1 10-10Z"
            fill="var(--mc-white)"
            stroke="var(--mc-brand-200)"
            strokeWidth="2"
          />
          <rect x="70" y="72" width="60" height="34" rx="8" fill="var(--mc-primary-soft)" />
          <path
            d="M100 79v20M90 89h20"
            stroke="var(--mc-primary)"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </>
      ) : null}

      {type === 'box' ? (
        <>
          <path
            d="M58 34l42-16 42 16v66l-42 16-42-16V34Z"
            fill="var(--mc-white)"
            stroke="var(--mc-brand-200)"
            strokeWidth="2"
          />
          <path d="M58 34l42 16 42-16-42-16-42 16Z" fill="var(--mc-primary-soft)" />
          <path d="M100 50v66" stroke="var(--mc-brand-200)" strokeWidth="2" />
          <path
            d="M100 72v20M90 82h20"
            stroke="var(--mc-primary)"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </>
      ) : null}

      {type === 'tube' ? (
        <>
          <rect x="86" y="16" width="28" height="14" rx="4" fill="var(--mc-brand-700)" />
          <path
            d="M80 30h40v82a12 12 0 0 1-12 12H92a12 12 0 0 1-12-12V30Z"
            fill="var(--mc-white)"
            stroke="var(--mc-brand-200)"
            strokeWidth="2"
          />
          <rect x="80" y="66" width="40" height="30" rx="6" fill="var(--mc-primary-soft)" />
          <path
            d="M100 74v14M93 81h14"
            stroke="var(--mc-primary)"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </>
      ) : null}

      {type === 'device' ? (
        <>
          <rect
            x="54"
            y="30"
            width="92"
            height="92"
            rx="16"
            fill="var(--mc-white)"
            stroke="var(--mc-brand-200)"
            strokeWidth="2"
          />
          <rect x="68" y="44" width="64" height="34" rx="8" fill="var(--mc-primary-soft)" />
          <path
            d="M78 66l10-12 10 8 12-16"
            fill="none"
            stroke="var(--mc-primary)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="86" cy="104" r="8" fill="var(--mc-brand-100)" />
          <circle cx="112" cy="104" r="8" fill="var(--mc-brand-100)" />
        </>
      ) : null}
    </svg>
  );
}
