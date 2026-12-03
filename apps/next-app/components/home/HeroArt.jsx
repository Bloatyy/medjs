/**
 * Decorative hero artwork drawn with inline SVG — no image assets required.
 */
export function HeroArt() {
  return (
    <svg className="mc-hero__art" viewBox="0 0 420 340" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="mc-hero-blob" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--mc-brand-100)" />
          <stop offset="100%" stopColor="var(--mc-tint-50)" />
        </linearGradient>
        <linearGradient id="mc-hero-capsule" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--mc-brand-500)" />
          <stop offset="100%" stopColor="var(--mc-brand-700)" />
        </linearGradient>
      </defs>

      <ellipse cx="215" cy="172" rx="180" ry="132" fill="url(#mc-hero-blob)" />
      <circle cx="60" cy="70" r="18" fill="var(--mc-brand-200)" opacity="0.55" />
      <circle cx="368" cy="262" r="12" fill="var(--mc-brand-200)" opacity="0.45" />

      {/* medicine bottle */}
      <g>
        <rect x="126" y="72" width="44" height="16" rx="5" fill="var(--mc-brand-700)" />
        <path
          d="M120 90h56a10 10 0 0 1 10 10v104a14 14 0 0 1-14 14h-48a14 14 0 0 1-14-14V100a10 10 0 0 1 10-10Z"
          fill="var(--mc-white)"
          stroke="var(--mc-brand-200)"
          strokeWidth="3"
        />
        <rect x="122" y="140" width="52" height="44" rx="10" fill="var(--mc-primary-soft)" />
        <path
          d="M148 150v24M136 162h24"
          stroke="var(--mc-primary)"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>

      {/* capsule */}
      <g transform="rotate(-28 268 150)">
        <rect
          x="228"
          y="128"
          width="80"
          height="34"
          rx="17"
          fill="var(--mc-white)"
          stroke="var(--mc-brand-200)"
          strokeWidth="3"
        />
        <path d="M268 128h23a17 17 0 0 1 0 34h-23v-34Z" fill="url(#mc-hero-capsule)" />
      </g>

      {/* blister strip */}
      <g transform="rotate(8 132 250)">
        <rect
          x="86"
          y="232"
          width="92"
          height="36"
          rx="10"
          fill="var(--mc-white)"
          stroke="var(--mc-brand-200)"
          strokeWidth="3"
        />
        {[104, 128, 152].map((x) => (
          <circle
            key={x}
            cx={x}
            cy="250"
            r="8"
            fill="var(--mc-brand-100)"
            stroke="var(--mc-brand-300)"
            strokeWidth="2"
          />
        ))}
      </g>

      {/* cross badge */}
      <g>
        <circle cx="316" cy="86" r="26" fill="var(--mc-primary)" opacity="0.14" />
        <circle cx="316" cy="86" r="18" fill="var(--mc-primary)" />
        <path
          d="M316 76v20M306 86h20"
          stroke="var(--mc-white)"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
