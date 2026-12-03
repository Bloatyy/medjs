

/**
 * The MediCare+ emblem: a capsule crossed by the medical plus, on the brand
 * gradient tile. Drawn as inline SVG so it stays crisp at every size and
 * needs no extra request. The Next.js storefront renders the same paths
 * (apps/next-app/components/Logo.jsx) and both favicons use them too.
 */
export function LogoEmblem({ className }) {
  return (
    <svg
      className={['mc-logo__emblem', className ?? ''].filter(Boolean).join(' ')}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="mc-logo-tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4f95f2" />
          <stop offset="1" stopColor="#123a80" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#mc-logo-tile)" />
      <rect width="40" height="20" rx="12" fill="#ffffff" fillOpacity="0.08" />
      <g transform="rotate(-45 17 23)">
        <rect x="6" y="18" width="22" height="10" rx="5" fill="#ffffff" fillOpacity="0.38" />
        <path d="M11 18h6v10h-6a5 5 0 0 1 0-10z" fill="#ffffff" />
      </g>
      <path d="M30 6.5v8M26 10.5h8" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

/** MediCare+ emblem and wordmark. */
export function Logo({ className, inverse = false }) {
  return (
    <span
      className={['mc-logo', inverse ? 'mc-logo--inverse' : '', className ?? '']
        .filter(Boolean)
        .join(' ')}
    >
      <LogoEmblem />
      <span className="mc-logo__word">
        MediCare<span className="mc-logo__plus">+</span>
      </span>
    </span>
  );
}
