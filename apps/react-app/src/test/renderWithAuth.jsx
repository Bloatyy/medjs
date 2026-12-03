import { render } from '@testing-library/react';

import { AuthProvider } from '../auth/AuthProvider';

/** Renders a component inside the authentication provider. */
export function renderWithAuth(ui) {
  return render(<AuthProvider>{ui}</AuthProvider>);
}
