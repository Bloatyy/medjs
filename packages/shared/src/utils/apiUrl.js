import { API_PREFIX } from '../constants/app.js';

/**
 * Builds the full URL of an API route.
 *
 * The Express application mounts every route under the API prefix, so a
 * client that talks to the bare origin would request a path that does not
 * exist. The configured base URL may point at the origin or already include
 * the prefix - both are normalised here, so a route path is always appended
 * to exactly one prefix.
 */
export function buildApiUrl(configuredBaseUrl, path) {
  const trimmed = (configuredBaseUrl ?? '').trim().replace(/\/+$/, '');
  const withoutPrefix = trimmed.toLowerCase().endsWith(API_PREFIX)
    ? trimmed.slice(0, -API_PREFIX.length)
    : trimmed;
  const suffix = path.startsWith('/') ? path : '/' + path;

  return withoutPrefix + API_PREFIX + suffix;
}
