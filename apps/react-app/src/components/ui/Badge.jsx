

export function Badge({ children, tone = 'primary', icon, className }) {
  const toneClass = tone === 'primary' ? '' : ` mc-badge--${tone}`;

  return (
    <span className={[`mc-badge${toneClass}`, className ?? ''].filter(Boolean).join(' ')}>
      {icon ? (
        <span className="mc-badge__icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}
