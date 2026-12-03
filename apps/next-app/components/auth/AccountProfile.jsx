'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FileText, Package, ShoppingBag, Store } from 'lucide-react';

import { isValidPhone, USER_ROLE_LABELS } from '@medicare/shared';

import { useAuth } from './AuthContext';
import { FormField } from './FormField';

/** The places a customer goes to most often, one click from the account. */
const QUICK_ACTIONS = [
  {
    title: 'My orders',
    text: 'Track deliveries, invoices and order again.',
    href: '/orders',
    icon: <Package size={20} />,
  },
  {
    title: 'Prescriptions',
    text: 'Upload a prescription and follow its review.',
    href: '/prescriptions',
    icon: <FileText size={20} />,
  },
  {
    title: 'Cart',
    text: 'Pick up where you left off and check out.',
    href: '/cart',
    icon: <ShoppingBag size={20} />,
  },
  {
    title: 'Shop medicines',
    text: 'Browse the full catalogue by category.',
    href: '/catalog',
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
 * The profile of the signed-in account.
 *
 * The page itself is protected on the server; this component only edits the
 * permitted fields and lets the API decide what is written.
 */
export function AccountProfile({ initialUser }) {
  const router = useRouter();
  const { user, signOut, updateProfile } = useAuth();
  const [name, setName] = useState(initialUser.name);
  const [phone, setPhone] = useState(initialUser.phone ?? '');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const account = user ?? initialUser;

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
      router.refresh();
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
      router.push('/');
      router.refresh();
    } catch {
      setFormError('The session could not be closed.');
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="mc-auth">
      <div className="mc-auth__panel">
        <span className="mc-eyebrow">MediCare+ account</span>
        <h1 className="mc-auth__title">Your account</h1>

        {initialUser.role === 'customer' ? (
          <nav className="mc-quick-grid" aria-label="Account shortcuts">
            {QUICK_ACTIONS.map((action) => (
              <Link className="mc-quick-card" href={action.href} key={action.title}>
                <span className="mc-quick-card__icon" aria-hidden="true">
                  {action.icon}
                </span>
                <span className="mc-quick-card__title">{action.title}</span>
                <span className="mc-quick-card__text">{action.text}</span>
              </Link>
            ))}
          </nav>
        ) : null}

        <dl className="mc-account__meta">
          <div>
            <dt className="mc-account__meta-label">Name</dt>
            <dd className="mc-account__meta-value">{account.name}</dd>
          </div>
          <div>
            <dt className="mc-account__meta-label">Email address</dt>
            <dd className="mc-account__meta-value">{account.email}</dd>
          </div>
          <div>
            <dt className="mc-account__meta-label">Role</dt>
            <dd className="mc-account__meta-value">
              <span className="mc-badge mc-badge--neutral">{USER_ROLE_LABELS[account.role]}</span>
            </dd>
          </div>
          <div>
            <dt className="mc-account__meta-label">Member since</dt>
            <dd className="mc-account__meta-value">{formatDate(account.createdAt)}</dd>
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

          <button className="mc-btn mc-btn--primary mc-btn--md" type="submit" disabled={isSaving}>
            <span className="mc-btn__label">{isSaving ? 'Saving…' : 'Save changes'}</span>
          </button>
        </form>

        <div className="mc-account__actions">
          <button
            className="mc-btn mc-btn--secondary mc-btn--md"
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
          >
            <span className="mc-btn__label">{isSigningOut ? 'Signing out…' : 'Sign out'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
