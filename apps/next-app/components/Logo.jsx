/**
 * The MediCare+ emblem: a capsule crossed by the medical plus, on the brand
 * gradient tile. It renders the same paths as the React storefront
 * (apps/react-app/src/components/ui/Logo.jsx) and the favicon (app/icon.svg),
 * so both storefronts carry one identical mark.
 */
export function LogoEmblem() {
  return (
    <svg className="mc-logo__emblem" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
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

/** The MediCare+ emblem and wordmark (without the surrounding link). */
export function LogoContent() {
  return (
    <>
      <LogoEmblem />
      <span className="mc-logo__word">
        MediCare<span className="mc-logo__plus">+</span>
      </span>
    </>
  );
}
