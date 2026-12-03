/**
 * Accepts a return path only when it is a path of this storefront.
 *
 * "//host" and "/\host" are protocol-relative URLs that browsers resolve to
 * another site, so they are rejected along with absolute URLs. Without this
 * check the sign-in page would be an open redirect.
 */
export function sanitizeReturnPath(value) {
  if (typeof value !== 'string' || !value.startsWith('/')) {
    return null;
  }

  const second = value.charAt(1);

  if (second === '/' || second === '\\') {
    return null;
  }

  return value;
}

/** Builds "/login?next=..." (or "/register?next=...") for a safe return path. */
export function authPath(base, returnPath) {
  const safe = sanitizeReturnPath(returnPath);
  return safe ? base + '?next=' + encodeURIComponent(safe) : base;
}
