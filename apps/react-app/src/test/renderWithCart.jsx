import { render } from '@testing-library/react';

import { AuthProvider } from '../auth/AuthProvider';
import { CartProvider } from '../cart/CartProvider';

/**
 * Renders a component inside the authentication and the cart provider.
 *
 * The storefront wraps every page in both providers, so a page that reads
 * the cart needs them as well.
 */
export function renderWithCart(ui) {
  return render(
    <AuthProvider>
      <CartProvider>{ui}</CartProvider>
    </AuthProvider>,
  );
}
