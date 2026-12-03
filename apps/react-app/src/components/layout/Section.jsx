

export function Section({ id, tone = 'default', labelledBy, className, children }) {
  const toneClass =
    tone === 'subtle' ? ' mc-section--subtle' : tone === 'muted' ? ' mc-section--muted' : '';

  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={[`mc-section${toneClass}`, className ?? ''].filter(Boolean).join(' ')}
    >
      {children}
    </section>
  );
}
