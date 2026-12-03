'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { checkPasswordStrength, isValidEmail, isValidPhone } from '@medicare/shared';

import { useAuth } from './AuthContext';
import { FormField } from './FormField';

export function RegisterForm({ nextPath = null }) {
  const router = useRouter();
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const nextErrors = {};

    if (name.trim().length < 2) {
      nextErrors.name = 'Enter your full name.';
    }

    if (email.trim().length === 0) {
      nextErrors.email = 'Enter an email address.';
    } else if (!isValidEmail(email)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (phone.trim().length > 0 && !isValidPhone(phone)) {
      nextErrors.phone = 'Enter a phone number with 6 to 19 digits.';
    }

    const strength = checkPasswordStrength(password);

    if (!strength.valid) {
      nextErrors.password = strength.issues.join(' ');
    }

    if (confirmPassword !== password) {
      nextErrors.confirmPassword = 'The two passwords do not match.';
    }

    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      await signUp({
        name: name.trim(),
        email: email.trim(),
        password,
        ...(phone.trim().length > 0 ? { phone: phone.trim() } : {}),
      });
      // A new account is a customer account, so it may go back to the page
      // that asked it to sign up.
      router.push(nextPath ?? '/account');
      router.refresh();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The account could not be created.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mc-auth">
      <div className="mc-auth__panel">
        <span className="mc-eyebrow">MediCare+ account</span>
        <h1 className="mc-auth__title">Create your account</h1>
        <p className="mc-auth__subtitle">
          One account for prescriptions, orders and delivery updates.
        </p>

        {formError ? (
          <p className="mc-alert mc-alert--error" role="alert">
            {formError}
          </p>
        ) : null}

        <form className="mc-form" onSubmit={handleSubmit} noValidate>
          <FormField
            id="register-name"
            label="Full name"
            autoComplete="name"
            value={name}
            onChange={setName}
            error={errors.name}
            required
            disabled={isSubmitting}
            placeholder="Ada Lovelace"
          />

          <FormField
            id="register-email"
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
            id="register-phone"
            label="Phone number"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={setPhone}
            error={errors.phone}
            hint="Optional. Used for delivery updates only."
            disabled={isSubmitting}
            placeholder="+91 80000 00000"
          />

          <FormField
            id="register-password"
            label="Password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            error={errors.password}
            hint="At least 12 characters, including a letter and a number."
            required
            disabled={isSubmitting}
          />

          <FormField
            id="register-confirm-password"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            error={errors.confirmPassword}
            required
            disabled={isSubmitting}
          />

          <button
            className="mc-btn mc-btn--primary mc-btn--md mc-btn--block"
            type="submit"
            disabled={isSubmitting}
          >
            <span className="mc-btn__label">
              {isSubmitting ? 'Creating your account…' : 'Create account'}
            </span>
          </button>
        </form>

        <p className="mc-auth__footnote">
          Already have an account?{' '}
          <a href={nextPath ? '/login?next=' + encodeURIComponent(nextPath) : '/login'}>Sign in</a>
        </p>
      </div>
    </div>
  );
}
