

import { buttonClassName } from './buttonStyles';

export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  iconLeft,
  iconRight,
  className,
  children,
  type = 'button',
  ...rest
}) {
  return (
    <button type={type} className={buttonClassName({ variant, size, block, className })} {...rest}>
      {iconLeft ? (
        <span className="mc-btn__icon" aria-hidden="true">
          {iconLeft}
        </span>
      ) : null}
      <span className="mc-btn__label">{children}</span>
      {iconRight ? (
        <span className="mc-btn__icon" aria-hidden="true">
          {iconRight}
        </span>
      ) : null}
    </button>
  );
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  block = false,
  iconLeft,
  iconRight,
  className,
  children,
  ...rest
}) {
  return (
    <a className={buttonClassName({ variant, size, block, className })} {...rest}>
      {iconLeft ? (
        <span className="mc-btn__icon" aria-hidden="true">
          {iconLeft}
        </span>
      ) : null}
      <span className="mc-btn__label">{children}</span>
      {iconRight ? (
        <span className="mc-btn__icon" aria-hidden="true">
          {iconRight}
        </span>
      ) : null}
    </a>
  );
}
