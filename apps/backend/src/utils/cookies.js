

/**
 * Parses a Cookie header into a plain object.
 *
 * The API only needs its own two cookies, so a small parser keeps the
 * dependency surface of the backend unchanged.
 */
export function parseCookieHeader(header) {
  const jar = {};

  if (!header) {
    return jar;
  }

  for (const part of header.split(';')) {
    const separator = part.indexOf('=');

    if (separator === -1) {
      continue;
    }

    const name = part.slice(0, separator).trim();

    if (name.length === 0) {
      continue;
    }

    let value = part.slice(separator + 1).trim();

    if (value.length > 1 && value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    }

    try {
      value = decodeURIComponent(value);
    } catch {
      // A malformed value is kept exactly as it arrived.
    }

    jar[name] = value;
  }

  return jar;
}

/** Reads a single cookie from the request. */
export function readCookie(req, name) {
  return parseCookieHeader(req.headers.cookie)[name];
}
