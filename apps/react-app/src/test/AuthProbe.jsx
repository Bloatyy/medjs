import { useAuth } from '../auth/authContext';

/**
 * A minimal component that shows the state of the authentication provider.
 *
 * The provider tests use it instead of a whole page, so they stay fast and
 * assert the provider itself.
 */
export function AuthProbe() {
  const { status, user } = useAuth();

  return (
    <div>
      <span data-testid="auth-status">{status}</span>
      <span data-testid="auth-email">{user?.email ?? 'anonymous'}</span>
    </div>
  );
}
