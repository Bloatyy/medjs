

/** Shared class name builder so links and buttons look identical. */
export function buttonClassName({
  variant = 'primary',
  size = 'md',
  block = false,
  className,
} = {}) {
  return [
    'mc-btn',
    `mc-btn--${variant}`,
    `mc-btn--${size}`,
    block ? 'mc-btn--block' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');
}
