

/**
 * The skip link of the storefront.
 *
 * The link keeps the Module 1 markup and appearance but moves the focus
 * without touching the location hash, because the hash carries the current
 * route.
 */
export function SkipLink() {
  const handleClick = (event) => {
    const target = document.getElementById('main-content');

    if (!target) {
      return;
    }

    event.preventDefault();
    target.setAttribute('tabindex', '-1');
    target.focus();
    target.scrollIntoView({ block: 'start' });
  };

  return (
    <a className="mc-skip-link" href="#main-content" onClick={handleClick}>
      Skip to main content
    </a>
  );
}
