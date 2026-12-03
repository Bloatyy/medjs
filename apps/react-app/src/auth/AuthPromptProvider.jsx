import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';

import { LogoEmblem } from '../components/ui/Logo';
import { buildLoginHash, buildRegisterHash } from '../router/routes';
import { AuthPromptContext } from './authPromptContext';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Owns the sign-in prompt of the storefront.
 *
 * Only a signed-in customer has a cart, so a visitor who tries to buy is
 * asked to sign in or create an account in a centred dialog instead of being
 * thrown onto the sign-in page. The dialog remembers where the visitor was,
 * and the sign-in and registration pages bring them back there afterwards.
 *
 * Accessibility: role="dialog" with aria-modal, the focus moves into the
 * dialog and is kept there (Tab wraps), Escape and the backdrop close it, and
 * the focus returns to the button that opened it.
 */
export function AuthPromptProvider({ children }) {
  const [request, setRequest] = useState(null);
  const dialogRef = useRef(null);
  const openerRef = useRef(null);
  const titleId = useId();
  const textId = useId();

  const close = useCallback(() => setRequest(null), []);

  const openAuthPrompt = useCallback((next = {}) => {
    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setRequest({ returnHash: window.location.hash || '#/', ...next });
  }, []);

  const isOpen = request !== null;

  // A page change (the Back button, a link elsewhere) closes the prompt, so it
  // never stays on top of a page it no longer belongs to.
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    window.addEventListener('hashchange', close);
    return () => window.removeEventListener('hashchange', close);
  }, [isOpen, close]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    // The page behind the dialog must not scroll while it is open.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector(FOCUSABLE)?.focus();

    const opener = openerRef.current;

    // Escape closes the dialog and Tab wraps inside it, so the keyboard
    // focus never wanders onto the page behind.
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close();
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) {
        return;
      }

      const focusable = Array.from(dialogRef.current.querySelectorAll(FOCUSABLE));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!first || !last) {
        return;
      }

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [isOpen, close]);

  const value = useMemo(() => ({ openAuthPrompt }), [openAuthPrompt]);

  return (
    <AuthPromptContext.Provider value={value}>
      {children}

      {request ? (
        <div className="mc-auth-prompt">
          <div className="mc-auth-prompt__backdrop" aria-hidden="true" onClick={close} />
          <div
            ref={dialogRef}
            className="mc-auth-prompt__dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={textId}
          >
            <button
              className="mc-auth-prompt__close"
              type="button"
              aria-label="Close"
              onClick={close}
            >
              <X size={18} aria-hidden="true" />
            </button>

            <span className="mc-auth-prompt__emblem" aria-hidden="true">
              <LogoEmblem />
            </span>

            <h2 className="mc-auth-prompt__title" id={titleId}>
              Sign in to continue
            </h2>
            <p className="mc-auth-prompt__text" id={textId}>
              {request.message ??
                'Sign in or create a free account to add medicines to your cart and order.'}
            </p>

            <div className="mc-auth-prompt__actions">
              <a
                className="mc-btn mc-btn--primary mc-btn--md mc-btn--block"
                href={buildLoginHash(request.returnHash)}
                onClick={close}
              >
                <span className="mc-btn__icon" aria-hidden="true">
                  <LogIn size={18} />
                </span>
                <span className="mc-btn__label">Sign in</span>
              </a>
              <a
                className="mc-btn mc-btn--secondary mc-btn--md mc-btn--block"
                href={buildRegisterHash(request.returnHash)}
                onClick={close}
              >
                <span className="mc-btn__icon" aria-hidden="true">
                  <UserPlus size={18} />
                </span>
                <span className="mc-btn__label">Create an account</span>
              </a>
            </div>

            <p className="mc-auth-prompt__note">
              <ShieldCheck size={14} aria-hidden="true" />
              Your details stay private. Prescriptions are seen only by our pharmacists.
            </p>

            <button className="mc-auth-prompt__dismiss" type="button" onClick={close}>
              Continue browsing
            </button>
          </div>
        </div>
      ) : null}
    </AuthPromptContext.Provider>
  );
}
