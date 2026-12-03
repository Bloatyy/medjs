'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { isValidEmail } from '@medicare/shared';

import { useAuth } from './AuthContext';
import { FormField } from './FormField';

/**
 * The sign-in form.
 *
 * The form validates in the browser for instant feedback; the API stays the
 * authority and decides whether the credentials are accepted.
 */
export function LoginForm({ nextPath = '/account' }) {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const nextErrors = {};

    if (email.trim().length === 0) {
      nextErrors.email = 'Enter the email address of your account.';
    } else if (!isValidEmail(email)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (password.length === 0) {
      nextErrors.password = 'Enter your password.';
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      await signIn({ email: email.trim(), password });
      router.push(nextPath);
      router.refresh();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The account could not be signed in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mc-auth">
      <div className="mc-auth__panel">
        <span className="mc-eyebrow">MediCare+ account</span>
        <h1 className="mc-auth__title">Sign in</h1>
        <p className="mc-auth__subtitle">
          Sign in to manage your prescriptions, addresses and orders.
        </p>

        {formError ? (
          <p className="mc-alert mc-alert--error" role="alert">
            {formError}
          </p>
        ) : null}

        <form className="mc-form" onSubmit={handleSubmit} noValidate>
          <FormField
            id="login-email"
            label="Email address"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={setEmail}
            error={errors.email}
            required
            disabled={isSubmitting}
            placeholder="you@example.com"
          />

          <FormField
            id="login-password"
            label="Password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={setPassword}
            error={errors.password}
            required
            disabled={isSubmitting}
          />

          <button
            className="mc-btn mc-btn--primary mc-btn--md mc-btn--block"
            type="submit"
            disabled={isSubmitting}
          >
            <span className="mc-btn__label">{isSubmitting ? 'Signing in…' : 'Sign in'}</span>
          </button>
        </form>

        <p className="mc-auth__footnote">
          New to MediCare+?{' '}
          <a
            href={
              nextPath !== '/account'
                ? '/register?next=' + encodeURIComponent(nextPath)
                : '/register'
            }
          >
            Create an account
          </a>
        </p>
      </div>
    </div>
  );
}
