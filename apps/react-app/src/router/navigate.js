

/**
 * Navigates to a hash route.
 *
 * A replaced navigation updates the URL without adding a history entry and
 * notifies the router, because replaceState does not emit a hashchange event
 * on its own.
 */
export function navigate(hash, options = {}) {
  const target = hash.startsWith('#') ? hash : '#' + hash;

  if (options.replace) {
    const current = window.location.hash;
    window.history.replaceState(null, '', target);

    if (current !== target) {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }

    return;
  }

  window.location.hash = target;
}
