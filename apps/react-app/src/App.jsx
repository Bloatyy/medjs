import { AuthPromptProvider } from './auth/AuthPromptProvider';
import { AuthProvider } from './auth/AuthProvider';
import { CartProvider } from './cart/CartProvider';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { CatalogPage } from './pages/CatalogPage';
import { AccountPage } from './pages/AccountPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MedicineDetailPage } from './pages/MedicineDetailPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { OrdersPage } from './pages/OrdersPage';
import { OrderDetailsPage } from './pages/OrderDetailsPage';
import { PharmacistPrescriptionDetailsPage } from './pages/PharmacistPrescriptionDetailsPage';
import { PharmacistPrescriptionsPage } from './pages/PharmacistPrescriptionsPage';
import { PrescriptionDetailsPage } from './pages/PrescriptionDetailsPage';
import { PrescriptionUploadPage } from './pages/PrescriptionUploadPage';
import { PrescriptionsPage } from './pages/PrescriptionsPage';
import { RegisterPage } from './pages/RegisterPage';
import { SkipLink } from './components/ui/SkipLink';
import { ToastProvider } from './toast/ToastProvider';
import { useHashRoute } from './router/useHashRoute';
import { useRouteScroll } from './router/useRouteScroll';

/**
 * The storefront shell.
 *
 * The application uses hash routing, which keeps it deployable as static
 * files and matches the anchor based navigation of the Module 1 design.
 */
export function App() {
  const route = useHashRoute();

  // Every new page starts at the top; section links scroll to their section.
  useRouteScroll(route);

  return (
    <AuthProvider>
      <AuthPromptProvider>
        <CartProvider>
          <ToastProvider>
            <SkipLink />

            {route.name === 'catalog' ? <CatalogPage /> : null}
            {route.name === 'medicine' ? <MedicineDetailPage slug={route.slug} /> : null}
            {route.name === 'home' ? <HomePage /> : null}
            {route.name === 'login' ? <LoginPage /> : null}
            {route.name === 'register' ? <RegisterPage /> : null}
            {route.name === 'account' ? <AccountPage /> : null}
            {route.name === 'prescriptions' ? <PrescriptionsPage /> : null}
            {route.name === 'prescription-upload' ? (
              <PrescriptionUploadPage replacesPrescriptionId={route.replaces ?? null} />
            ) : null}
            {route.name === 'prescription-detail' ? (
              <PrescriptionDetailsPage id={route.id} />
            ) : null}
            {route.name === 'pharmacist-prescriptions' ? <PharmacistPrescriptionsPage /> : null}
            {route.name === 'pharmacist-prescription-detail' ? (
              <PharmacistPrescriptionDetailsPage id={route.id} />
            ) : null}
            {route.name === 'cart' ? <CartPage /> : null}
            {route.name === 'checkout' ? <CheckoutPage /> : null}
            {route.name === 'order' ? (
              <OrderConfirmationPage orderNumber={route.orderNumber} />
            ) : null}
            {route.name === 'orders' ? <OrdersPage /> : null}
            {route.name === 'order-detail' ? (
              <OrderDetailsPage orderNumber={route.orderNumber} />
            ) : null}
            {route.name === 'admin' ? <AdminDashboardPage /> : null}
          </ToastProvider>
        </CartProvider>
      </AuthPromptProvider>
    </AuthProvider>
  );
}
