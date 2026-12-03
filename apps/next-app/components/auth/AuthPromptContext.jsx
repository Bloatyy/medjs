'use client';

import { createContext, useContext } from 'react';

export const AuthPromptContext = createContext(null);

/** Used only without a provider (a component rendered on its own). */
const NO_PROMPT = { openAuthPrompt: () => undefined };

/**
 * Opens the centred sign-in / sign-up dialog. The root layout always renders
 * the provider, so the fallback only matters for isolated rendering.
 */
export function useAuthPrompt() {
  return useContext(AuthPromptContext) ?? NO_PROMPT;
}
