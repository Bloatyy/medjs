import { useEffect, useState } from 'react';

import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { FormField } from '../components/auth/FormField';
import { Button } from '../components/ui/Button';
import { useAuth } from '../auth/authContext';
import { hasErrors, validateRegisterForm } from '../auth/formValidation';
import { navigate } from '../router/navigate';
import { buildAccountHash, buildLoginHash, readReturnHash } from '../router/routes';

/**
 * The registration page.
 *
 * The password rules are the ones of the API, so the form never promises
 * something the backend would refuse.
 */
export function RegisterPage() {
  const { status, signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Where the visitor was before the sign-in prompt sent them here.
  const [returnHash] = useState(() => readReturnHash(window.location.hash));

  useEffect(() => {
    if (status === 'authenticated') {
      navigate(returnHash ?? buildAccountHash(), { replace: true });
    }
  }, [status, returnHash]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const nextErrors = validateRegisterForm({ name, email, password, confirmPassword, phone });

    setErrors(nextErrors);
    setFormError(null);

    if (hasErrors(nextErrors)) {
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
      // A new account is always a customer account, so it may return to the
      // page that asked it to sign up.
      navigate(returnHash ?? buildAccountHash());
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The account could not be created.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Header />

      <main id="main-content">
        <Section tone="subtle" labelledBy="register-heading">
          <Container narrow>
            <div className="mc-auth">
              <div className="mc-auth__panel">
                <span className="mc-eyebrow">MediCare+ account</span>
                <h1 className="mc-auth__title" id="register-heading">
                  Create your account
                </h1>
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

                  <Button type="submit" block disabled={isSubmitting}>
                    {isSubmitting ? 'Creating your account…' : 'Create account'}
                  </Button>
                </form>

                <p className="mc-auth__footnote">
                  Already have an account? <a href={buildLoginHash(returnHash)}>Sign in</a>
                </p>
              </div>
            </div>
          </Container>
        </Section>
      </main>

      <Footer />
    </>
  );
}
