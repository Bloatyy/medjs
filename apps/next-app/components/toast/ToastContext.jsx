'use client';

import { createContext, useContext } from 'react';

export const ToastContext = createContext(null);

/** A component rendered on its own (a test, a preview) simply shows nothing. */
const NO_TOASTS = { showToast: () => undefined };

/** Shows feedback that does not interrupt the customer. */
export function useToast() {
  return useContext(ToastContext) ?? NO_TOASTS;
}
