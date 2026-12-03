import { createContext, useContext } from 'react';

export const AuthPromptContext = createContext(null);

/**
 * Opens the centred sign-in / sign-up dialog.
 *
 * Without a provider (a component rendered on its own in a test) the hook
 * falls back to the sign-in page, so a purchase action never dead-ends.
 */
export function useAuthPrompt() {
  return (
    useContext(AuthPromptContext) ?? {
      openAuthPrompt: () => {
        window.location.hash = '#/login';
      },
    }
  );
}
