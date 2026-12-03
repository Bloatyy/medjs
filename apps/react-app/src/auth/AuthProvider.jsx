import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  fetchCsrfToken,
  getCurrentUser,
  login,
  logout,
  register,
  updateProfile,
} from '../services/auth';
import { AuthContext } from './authContext';

/**
 * Restores and owns the authentication state of the storefront.
 *
 * The session lives in an HTTP-only cookie, so the only way to learn who the
 * visitor is to ask the backend. The provider does exactly that on startup
 * and keeps the answer for the whole application.
 */
export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading');
  const [user, setUser] = useState(null);

  const refresh = useCallback(async () => {
    try {
      const current = await getCurrentUser();

      setUser(current);
      setStatus(current ? 'authenticated' : 'anonymous');
    } catch {
      setUser(null);
      setStatus('anonymous');
    }
  }, []);

  // The security token is fetched up front so the first form submission
  // does not have to wait for it.
  useEffect(() => {
    let cancelled = false;

    const restore = async () => {
      try {
        await fetchCsrfToken();
      } catch {
        // A missing token is requested again before the first mutation.
      }

      if (cancelled) {
        return;
      }

      try {
        const current = await getCurrentUser();

        if (cancelled) {
          return;
        }

        setUser(current);
        setStatus(current ? 'authenticated' : 'anonymous');
      } catch {
        if (!cancelled) {
          setUser(null);
          setStatus('anonymous');
        }
      }
    };

    void restore();

    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (input) => {
    const authenticated = await login(input);

    setUser(authenticated);
    setStatus('authenticated');

    return authenticated;
  }, []);

  const signUp = useCallback(async (input) => {
    const created = await register(input);

    setUser(created);
    setStatus('authenticated');
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logout();
    } finally {
      setUser(null);
      setStatus('anonymous');
    }
  }, []);

  const update = useCallback(async (input) => {
    const updated = await updateProfile(input);

    setUser(updated);
  }, []);

  const value = useMemo(
    () => ({ status, user, signIn, signUp, signOut, updateProfile: update, refresh }),
    [status, user, signIn, signUp, signOut, update, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
