'use client';

import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);

/**
 * Reads the authentication state.
 *
 * The hook only works inside an AuthProvider, because the state is restored
 * from the backend session rather than from the browser.
 */
export function useAuth() {
  const value = useContext(AuthContext);

  if (!value) {
    throw new Error('useAuth must be used inside an <AuthProvider>.');
  }

  return value;
}
