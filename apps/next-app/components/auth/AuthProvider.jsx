'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  fetchCsrfToken,
  getCurrentUser,
  login,
  logout,
  register,
  updateProfile,
} from '../../lib/authClient';
import { AuthContext } from './AuthContext';

/**
 * Restores and owns the authentication state of the storefront.
 *
 * The session lives in an HTTP-only cookie of the API, so the browser asks
 * the API who the visitor is and keeps the answer for the whole page.
 */
export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading');
  const [user, setUser] = useState(null);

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
    () => ({ status, user, signIn, signUp, signOut, updateProfile: update }),
    [status, user, signIn, signUp, signOut, update],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
