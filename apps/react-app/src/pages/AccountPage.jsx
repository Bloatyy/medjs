import { useEffect, useState } from 'react';

import { isValidPhone, USER_ROLE_LABELS } from '@medicare/shared';
import { FileText, Package, ShoppingBag, Store } from 'lucide-react';

import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { FormField } from '../components/auth/FormField';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useAuth } from '../auth/authContext';
import { navigate } from '../router/navigate';
import {
  buildCartHash,
  buildCatalogHash,
  buildLoginHash,
  buildOrdersHash,
  buildPrescriptionsHash,
} from '../router/routes';

/** The places a customer goes to most often, one click from the account. */
const QUICK_ACTIONS = [
  {
    title: 'My orders',
    text: 'Track deliveries, invoices and order again.',
    href: buildOrdersHash(),
    icon: <Package size={20} />,
  },
  {
    title: 'Prescriptions',
    text: 'Upload a prescription and follow its review.',
    href: buildPrescriptionsHash(),
    icon: <FileText size={20} />,
  },
  {
    title: 'Cart',
    text: 'Pick up where you left off and check out.',
    href: buildCartHash(),
    icon: <ShoppingBag size={20} />,
  },
  {
    title: 'Shop medicines',
    text: 'Browse the full catalogue by category.',
    href: buildCatalogHash({}),
    icon: <Store size={20} />,
  },
];

/** Formats a date the way the rest of the storefront does. */
function formatDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * The account page.
 *
 * The page is protected: an anonymous visitor is offered the sign-in page
 * instead of the profile. The profile data itself is always fetched from
 * the API, which decides what the caller may see.
 */
export function AccountPage() {
  const { status, user, signOut, updateProfile } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phone ?? '');
    }
  }, [user]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSaving) {
      return;
    }

    const nextErrors = {};

    if (name.trim().length < 2) {
      nextErrors.name = 'Enter your full name.';
    }

    if (phone.trim().length > 0 && !isValidPhone(phone)) {
      nextErrors.phone = 'Enter a phone number with 6 to 19 digits.';
    }

    setErrors(nextErrors);
    setFormError(null);
    setNotice(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSaving(true);

    try {
      await updateProfile({
        name: name.trim(),
        phone: phone.trim().length > 0 ? phone.trim() : null,
      });
      setNotice('Your profile has been updated.');
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The profile could not be updated.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    if (isSigningOut) {
      return;
    }

    setIsSigningOut(true);

    try {
      await signOut();
      navigate(buildLoginHash());
    } catch {
      setFormError('The session could not be closed.');
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <>
      <Header />

      <main id="main-content">
        <Section tone="subtle" labelledBy="account-heading">
          <Container narrow>
            <div className="mc-auth">
              <div className="mc-auth__panel">
                <span className="mc-eyebrow">MediCare+ account</span>
                <h1 className="mc-auth__title" id="account-heading">
                  Your account
                </h1>

                {status === 'loading' ? (
                  <p className="mc-catalog-status" role="status">
                    Checking your session…
                  </p>
                ) : null}

                {status === 'anonymous' ? (
                  <div className="mc-account__locked">
                    <p className="mc-account__locked-text">
                      Sign in to see your profile, prescriptions and orders.
                    </p>
                    <Button onClick={() => navigate(buildLoginHash())}>Sign in</Button>
                  </div>
                ) : null}

                {status === 'authenticated' && user ? (
                  <>
                    {user.role === 'customer' ? (
                      <nav className="mc-quick-grid" aria-label="Account shortcuts">
                        {QUICK_ACTIONS.map((action) => (
                          <a className="mc-quick-card" href={action.href} key={action.title}>
                            <span className="mc-quick-card__icon" aria-hidden="true">
                              {action.icon}
                            </span>
                            <span className="mc-quick-card__title">{action.title}</span>
                            <span className="mc-quick-card__text">{action.text}</span>
                          </a>
                        ))}
                      </nav>
                    ) : null}

                    <dl className="mc-account__meta">
                      <div>
                        <dt className="mc-account__meta-label">Name</dt>
                        <dd className="mc-account__meta-value">{user.name}</dd>
                      </div>
                      <div>
                        <dt className="mc-account__meta-label">Email address</dt>
                        <dd className="mc-account__meta-value">{user.email}</dd>
                      </div>
                      <div>
                        <dt className="mc-account__meta-label">Role</dt>
                        <dd className="mc-account__meta-value">
                          <Badge tone="neutral">{USER_ROLE_LABELS[user.role]}</Badge>
                        </dd>
                      </div>
                      <div>
                        <dt className="mc-account__meta-label">Member since</dt>
                        <dd className="mc-account__meta-value">{formatDate(user.createdAt)}</dd>
                      </div>
                    </dl>

                    {formError ? (
                      <p className="mc-alert mc-alert--error" role="alert">
                        {formError}
                      </p>
                    ) : null}

                    {notice ? (
                      <p className="mc-alert mc-alert--success" role="status">
                        {notice}
                      </p>
                    ) : null}

                    <h2 className="mc-account__section-title">Edit your profile</h2>

                    <form className="mc-form" onSubmit={handleSubmit} noValidate>
                      <FormField
                        id="account-name"
                        label="Full name"
                        autoComplete="name"
                        value={name}
                        onChange={setName}
                        error={errors.name}
                        required
                        disabled={isSaving}
                      />

                      <FormField
                        id="account-phone"
                        label="Phone number"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={setPhone}
                        error={errors.phone}
                        hint="Leave it empty to remove the number from your account."
                        disabled={isSaving}
                      />

                      <Button type="submit" disabled={isSaving}>
                        {isSaving ? 'Saving…' : 'Save changes'}
                      </Button>
                    </form>

                    <div className="mc-account__actions">
                      <Button variant="secondary" onClick={handleSignOut} disabled={isSigningOut}>
                        {isSigningOut ? 'Signing out…' : 'Sign out'}
                      </Button>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </Container>
        </Section>
      </main>

      <Footer />
    </>
  );
}
