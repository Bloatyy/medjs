import { useEffect, useRef, useState } from 'react';

import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS } from '@medicare/shared';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';

import { useAuth } from '../auth/authContext';
import { useCart } from '../cart/cartContext';
import { FormField } from '../components/auth/FormField';
import { CheckoutSteps } from '../components/cart/CheckoutSteps';
import { CartTotalsPanel } from '../components/cart/CartTotalsPanel';
import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { Badge } from '../components/ui/Badge';
import { Button, ButtonLink } from '../components/ui/Button';
import { navigate } from '../router/navigate';
import { buildCartHash, buildLoginHash, buildOrderHash } from '../router/routes';
import {
  createIdempotencyKey,
  createRazorpayOrder,
  getCheckoutSummary,
  placeOrder,
} from '../services/checkout';
import { loadRazorpayCheckoutScript } from '../services/razorpay';

/** The address of a customer that never checked out. */
const EMPTY_ADDRESS = {
  fullName: '',
  phone: '',
  line1: '',
  line2: null,
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
};

/**
 * The checkout of the signed-in customer.
 *
 * The page sends the address and the payment method; the API calculates the
 * prices, checks the stock and the prescriptions and creates the order.
 */
export function CheckoutPage() {
  const { status: authStatus, user } = useAuth();
  const { reload: reloadCart } = useCart();
  const [summary, setSummary] = useState(null);
  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [isPlacing, setIsPlacing] = useState(false);
  const idempotencyKey = useRef(createIdempotencyKey());

  const isCustomer = user !== null && user.role === 'customer';

  useEffect(() => {
    if (authStatus !== 'authenticated' || !isCustomer) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    setIsLoading(true);
    setError(null);

    getCheckoutSummary(controller.signal)
      .then((payload) => {
        setSummary(payload);
        setAddress((current) => ({
          ...current,
          ...(payload.deliveryAddress ?? {}),
          fullName: payload.deliveryAddress?.fullName ?? current.fullName ?? '',
          phone: payload.deliveryAddress?.phone ?? current.phone ?? '',
        }));
        setIsLoading(false);
      })
      .catch((cause) => {
        if (controller.signal.aborted) {
          return;
        }

        setError(cause instanceof Error ? cause.message : 'The checkout could not be loaded.');
        setIsLoading(false);
      });

    return () => controller.abort();
  }, [authStatus, isCustomer]);

  const updateAddress = (field, value) => {
    setAddress((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isPlacing) {
      return;
    }

    setFormError(null);

    const missing = (
      [
        ['fullName', 'the name of the recipient'],
        ['phone', 'the contact number'],
        ['line1', 'the address'],
        ['city', 'the city'],
        ['state', 'the state'],
        ['postalCode', 'the postal code'],
        ['country', 'the country'],
      ]
    ).find(([field]) => (address[field] ?? '').toString().trim().length === 0);

    if (missing) {
      setFormError('Please fill in ' + missing[1] + '.');
      return;
    }

    const normalizedAddress = {
      ...address,
      line2: address.line2 || null,
    };

    setIsPlacing(true);

    if (paymentMethod === PAYMENT_METHODS.RAZORPAY) {
      try {
        const [RazorpayCheckout, gatewayOrder] = await Promise.all([
          loadRazorpayCheckoutScript(),
          createRazorpayOrder(normalizedAddress),
        ]);

        const rzp = new RazorpayCheckout({
          key: gatewayOrder.keyId,
          amount: gatewayOrder.amount,
          currency: gatewayOrder.currency,
          name: 'MediCare+ Pharmacy',
          description: 'Medicine Order (Test Mode)',
          order_id: gatewayOrder.orderId,
          prefill: {
            name: gatewayOrder.customerName,
            email: gatewayOrder.customerEmail,
            contact: gatewayOrder.customerPhone,
          },
          theme: {
            color: '#0f766e',
          },
          handler: async (paymentResult) => {
            try {
              const result = await placeOrder(
                {
                  deliveryAddress: normalizedAddress,
                  paymentMethod: PAYMENT_METHODS.RAZORPAY,
                  razorpay: {
                    razorpayOrderId: paymentResult.razorpay_order_id,
                    razorpayPaymentId: paymentResult.razorpay_payment_id,
                    razorpaySignature: paymentResult.razorpay_signature,
                  },
                },
                idempotencyKey.current,
              );

              reloadCart();
              navigate(buildOrderHash(result.order.orderNumber));
            } catch (err) {
              setFormError(
                err instanceof Error
                  ? err.message
                  : 'Payment could not be verified. Please try again.',
              );
              setIsPlacing(false);
            }
          },
          modal: {
            ondismiss: () => {
              setFormError('Payment window closed before completion. You can try again.');
              setIsPlacing(false);
            },
          },
        });

        rzp.on('payment.failed', (failure) => {
          setFormError(
            failure.error?.description ?? 'Razorpay test payment failed. Please try again.',
          );
          setIsPlacing(false);
        });

        rzp.open();
      } catch (err) {
        setFormError(err instanceof Error ? err.message : 'Unable to start Razorpay checkout.');
        setIsPlacing(false);
      }
      return;
    }

    try {
      const result = await placeOrder(
        {
          deliveryAddress: normalizedAddress,
          paymentMethod,
        },
        idempotencyKey.current,
      );

      reloadCart();
      navigate(buildOrderHash(result.order.orderNumber));
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The order could not be placed.');
      setIsPlacing(false);
    }
  };

  const isBlocked = summary !== null && !summary.canCheckout;

  return (
    <>
      <Header />

      <main id="main-content">
        <Section tone="subtle" labelledBy="checkout-heading">
          <Container>
            {isCustomer ? <CheckoutSteps current={2} /> : null}

            <a className="mc-detail__back" href={buildCartHash()}>
              <ArrowLeft size={16} aria-hidden="true" />
              Back to the cart
            </a>

            <span className="mc-eyebrow">Checkout</span>
            <h1 className="mc-page-title" id="checkout-heading">
              Where should we deliver your order?
            </h1>
            <p className="mc-page-lead">
              We check stock and prescriptions one last time when you place the order. Nothing is
              charged online: you pay in cash when your medicines arrive.
            </p>

            {authStatus === 'loading' ? (
              <p className="mc-catalog-status" role="status">
                Checking your session...
              </p>
            ) : null}

            {authStatus === 'anonymous' ? (
              <div className="mc-account__locked">
                <p className="mc-account__locked-text">Sign in to finish your order.</p>
                <ButtonLink href={buildLoginHash()}>Sign in</ButtonLink>
              </div>
            ) : null}

            {authStatus === 'authenticated' && !isCustomer ? (
              <div className="mc-state mc-state--error" role="alert">
                <h2 className="mc-state__title">This area is for customers</h2>
                <p className="mc-state__description">Only a customer account can place an order.</p>
              </div>
            ) : null}

            {authStatus === 'authenticated' && isCustomer && isLoading ? (
              <p className="mc-catalog-status" role="status">
                Loading the checkout...
              </p>
            ) : null}

            {authStatus === 'authenticated' && isCustomer && !isLoading && error ? (
              <div className="mc-state mc-state--error" role="alert">
                <h2 className="mc-state__title">The checkout could not be loaded</h2>
                <p className="mc-state__description">{error}</p>
              </div>
            ) : null}

            {authStatus === 'authenticated' && isCustomer && !isLoading && !error && summary ? (
              <div className="mc-checkout">
                <form className="mc-form mc-checkout__form" onSubmit={handleSubmit} noValidate>
                  <section className="mc-checkout__section" aria-labelledby="address-heading">
                    <h2 className="mc-account__section-title" id="address-heading">
                      Delivery address
                    </h2>

                    <FormField
                      id="checkout-name"
                      label="Full name"
                      value={address.fullName}
                      onChange={(value) => updateAddress('fullName', value)}
                      autoComplete="name"
                      required
                      disabled={isPlacing}
                    />

                    <FormField
                      id="checkout-phone"
                      label="Phone number"
                      type="tel"
                      value={address.phone}
                      onChange={(value) => updateAddress('phone', value)}
                      autoComplete="tel"
                      inputMode="tel"
                      required
                      disabled={isPlacing}
                    />

                    <FormField
                      id="checkout-line1"
                      label="Address"
                      value={address.line1}
                      onChange={(value) => updateAddress('line1', value)}
                      autoComplete="address-line1"
                      required
                      disabled={isPlacing}
                    />

                    <FormField
                      id="checkout-line2"
                      label="Address line 2"
                      value={address.line2 ?? ''}
                      onChange={(value) => updateAddress('line2', value)}
                      autoComplete="address-line2"
                      hint="A flat, a landmark or a floor - it is optional."
                      disabled={isPlacing}
                    />

                    <div className="mc-checkout__grid">
                      <FormField
                        id="checkout-city"
                        label="City"
                        value={address.city}
                        onChange={(value) => updateAddress('city', value)}
                        autoComplete="address-level2"
                        required
                        disabled={isPlacing}
                      />

                      <FormField
                        id="checkout-state"
                        label="State"
                        value={address.state}
                        onChange={(value) => updateAddress('state', value)}
                        autoComplete="address-level1"
                        required
                        disabled={isPlacing}
                      />

                      <FormField
                        id="checkout-postal"
                        label="Postal code"
                        value={address.postalCode}
                        onChange={(value) => updateAddress('postalCode', value)}
                        autoComplete="postal-code"
                        inputMode="numeric"
                        required
                        disabled={isPlacing}
                      />

                      <FormField
                        id="checkout-country"
                        label="Country"
                        value={address.country}
                        onChange={(value) => updateAddress('country', value)}
                        autoComplete="country-name"
                        required
                        disabled={isPlacing}
                      />
                    </div>
                  </section>

                  <section className="mc-checkout__section" aria-labelledby="payment-heading">
                    <h2 className="mc-account__section-title" id="payment-heading">
                      Payment method
                    </h2>

                    <div
                      className="mc-checkout__payment"
                      role="radiogroup"
                      aria-label="Payment method"
                    >
                      {summary.paymentMethods.map((option) => {
                        const isRazorpay = option.method === PAYMENT_METHODS.RAZORPAY;
                        const isConfigured = !isRazorpay || summary.razorpayConfigured !== false;

                        return (
                          <label className="mc-checkout__payment-option" key={option.method}>
                            <input
                              type="radio"
                              name="payment-method"
                              value={option.method}
                              aria-label={PAYMENT_METHOD_LABELS[option.method]}
                              checked={paymentMethod === option.method}
                              onChange={() => setPaymentMethod(option.method)}
                              disabled={isPlacing}
                            />
                            <span>
                              <span className="mc-checkout__payment-title">
                                {PAYMENT_METHOD_LABELS[option.method]}
                              </span>
                              <span className="mc-form-note">
                                {isRazorpay
                                  ? isConfigured
                                    ? 'Pay online using UPI, Test Cards, or Netbanking (Razorpay Test Mode).'
                                    : 'Test Mode keys (RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET) are not configured on the backend yet.'
                                  : 'Pay the courier when the order arrives.'}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>

                    <p className="mc-form-note">
                      <ShieldCheck size={14} aria-hidden="true" />{' '}
                      {paymentMethod === PAYMENT_METHODS.RAZORPAY
                        ? 'Payments are verified on the server using Razorpay cryptographic signatures.'
                        : 'Cash on delivery is collected when your medicines arrive.'}
                    </p>
                  </section>

                  {summary.issues.length > 0 ? (
                    <div className="mc-checkout__issues">
                      {summary.issues.map((issue) => (
                        <p
                          className="mc-alert mc-alert--error"
                          role="alert"
                          key={issue.code + (issue.medicineId ?? '')}
                        >
                          {issue.message}
                        </p>
                      ))}
                    </div>
                  ) : null}

                  {formError ? (
                    <p className="mc-alert mc-alert--error" role="alert">
                      {formError}
                    </p>
                  ) : null}

                  <Button
                    type="submit"
                    variant="primary"
                    block
                    disabled={isPlacing || isBlocked}
                    iconLeft={<Lock size={16} />}
                  >
                    {isPlacing
                      ? paymentMethod === PAYMENT_METHODS.RAZORPAY
                        ? 'Processing Razorpay payment...'
                        : 'Placing the order...'
                      : isBlocked
                        ? 'The order cannot be placed yet'
                        : paymentMethod === PAYMENT_METHODS.RAZORPAY
                          ? 'Pay with Razorpay (Test Mode)'
                          : 'Place the order'}
                  </Button>
                </form>

                <aside className="mc-checkout__aside">
                  <h2 className="mc-account__section-title">Your order</h2>

                  <ul className="mc-checkout__items">
                    {summary.items.map((item) => (
                      <li className="mc-checkout__item" key={item.medicineId}>
                        <span className="mc-checkout__item-name">
                          {item.name} <span>× {item.quantity}</span>
                        </span>
                        <span className="mc-checkout__item-total">
                          ₹{item.lineTotal.toLocaleString('en-IN')}
                        </span>
                        {item.requiresPrescription ? (
                          <Badge
                            tone={item.prescriptionReadiness === 'approved' ? 'accent' : 'danger'}
                          >
                            {item.prescriptionReadiness === 'approved'
                              ? 'Prescription approved'
                              : 'Prescription missing'}
                          </Badge>
                        ) : null}
                      </li>
                    ))}
                  </ul>

                  <CartTotalsPanel totals={summary.totals} />
                </aside>
              </div>
            ) : null}
          </Container>
        </Section>
      </main>

      <Footer />
    </>
  );
}
