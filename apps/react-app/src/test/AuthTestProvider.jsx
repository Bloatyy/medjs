

import { AuthProvider } from '../auth/AuthProvider';

/**
 * Wraps a component in the authentication provider.
 *
 * The provider restores the session from the backend, so every test that
 * renders a storefront component needs it.
 */
export function AuthTestProvider({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}
