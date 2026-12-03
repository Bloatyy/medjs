import { useEffect, useState } from 'react';

import { Container } from '../components/layout/Container';
import { Footer } from '../components/layout/Footer';
import { Header } from '../components/layout/Header';
import { Section } from '../components/layout/Section';
import { FormField } from '../components/auth/FormField';
import { Button } from '../components/ui/Button';
import { useAuth } from '../auth/authContext';
import { hasErrors, validateLoginForm } from '../auth/formValidation';
import { navigate } from '../router/navigate';
import { buildRegisterHash, buildRoleHomeHash, readReturnHash } from '../router/routes';

/**
 * The sign-in page.
 *
 * The form is validated in the browser for instant feedback and the API
 * remains the authority: it decides whether the credentials are accepted.
 */
export function LoginPage() {
  const { status, user, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Where a customer was before the sign-in prompt sent them here.
  const [returnHash] = useState(() => readReturnHash(window.location.hash));

  // A visitor who already has a session does not need the sign-in form.
  useEffect(() => {
    if (status === 'authenticated' && user) {
      navigate(user.role === 'customer' && returnHash ? returnHash : buildRoleHomeHash(user.role), {
        replace: true,
      });
    }
  }, [status, user, returnHash]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const nextErrors = validateLoginForm({ email, password });

    setErrors(nextErrors);
    setFormError(null);

    if (hasErrors(nextErrors)) {
      return;
    }

    setIsSubmitting(true);

    try {
      const account = await signIn({ email: email.trim(), password });

      // The redirect only decides where the browser goes next. The role comes
      // from the session the API created, and every protected route checks it
      // again on the server.
      // A customer goes back to what they were doing (for example the
      // medicine they wanted); staff always land on their own dashboard.
      navigate(
        account.role === 'customer' && returnHash ? returnHash : buildRoleHomeHash(account.role),
      );
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The account could not be signed in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Header />

      <main id="main-content">
        <Section tone="subtle" labelledBy="login-heading">
          <Container narrow>
            <div className="mc-auth">
              <div className="mc-auth__panel">
                <span className="mc-eyebrow">MediCare+ account</span>
                <h1 className="mc-auth__title" id="login-heading">
                  Sign in
                </h1>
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

                  <Button type="submit" block disabled={isSubmitting}>
                    {isSubmitting ? 'Signing in…' : 'Sign in'}
                  </Button>
                </form>

                <p className="mc-auth__footnote">
                  New to MediCare+? <a href={buildRegisterHash(returnHash)}>Create an account</a>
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
