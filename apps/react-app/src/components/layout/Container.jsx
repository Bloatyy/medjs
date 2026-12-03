

export function Container({ children, className, narrow = false }) {
  return (
    <div
      className={['mc-container', narrow ? 'mc-container--narrow' : '', className ?? '']
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  );
}
