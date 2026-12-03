import { useEffect, useId, useRef, useState } from 'react';
import {
  ChevronDown,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  FileUp,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Truck,
  UserRound,
  X,
} from 'lucide-react';

import { canReviewPrescriptions } from '@medicare/shared';

import { CategoryMenu } from './CategoryMenu';
import { Container } from './Container';
import { SearchBox } from './SearchBox';
import { Logo } from '../ui/Logo';
import { useAuth } from '../../auth/authContext';
import { useCart } from '../../cart/cartContext';
import { navigate } from '../../router/navigate';
import {
  buildAccountHash,
  buildAdminDashboardHash,
  buildCartHash,
  buildCatalogHash,
  buildHomeHash,
  buildLoginHash,
  buildOrdersHash,
  buildPharmacistPrescriptionsHash,
  buildPrescriptionUploadHash,
  buildPrescriptionsHash,
} from '../../router/routes';
import { CATEGORIES } from '../../data/categories';
import { useHashRoute } from '../../router/useHashRoute';

const BASE_LINKS = [
  { label: 'Home', href: '#/', routes: ['home'] },
  { label: 'Shop', href: '#/catalog', routes: ['catalog', 'medicine'] },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Support', href: '#support' },
];

/** Two letters for the avatar, from the account name. */
function initialsOf(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1] ?? '') : '';
  const letters = last ? first.charAt(0) + last.charAt(0) : first.slice(0, 2);

  return letters.toUpperCase() || '?';
}

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isBumping, setIsBumping] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const mobileNavId = useId();
  const accountMenuId = useId();
  const accountRef = useRef(null);
  const previousCount = useRef(null);
  const route = useHashRoute();
  const { status, user, signOut } = useAuth();
  const { itemCount } = useCart();

  const isAuthenticated = status === 'authenticated' && user !== null;
  const isCustomer = user !== null && user.role === 'customer';
  const isReviewer = user !== null && canReviewPrescriptions(user.role);
  const isAdmin = user !== null && user.role === 'admin';

  // The account itself lives in the account menu; the bar keeps the links a
  // customer uses on every visit, so the journey is one click away.
  const navLinks = [
    ...BASE_LINKS,
    ...(isAuthenticated
      ? [
          {
            label: 'My Orders',
            href: buildOrdersHash(),
            routes: ['orders', 'order-detail', 'order'],
          },
          {
            label: 'Prescriptions',
            href: buildPrescriptionsHash(),
            routes: ['prescriptions', 'prescription-upload', 'prescription-detail'],
          },
          ...(isReviewer
            ? [
                {
                  label: 'Review queue',
                  href: buildPharmacistPrescriptionsHash(),
                  routes: ['pharmacist-prescriptions', 'pharmacist-prescription-detail'],
                },
              ]
            : []),
          ...(isAdmin
            ? [{ label: 'Admin', href: buildAdminDashboardHash(), routes: ['admin'] }]
            : []),
        ]
      : [{ label: 'Sign in', href: buildLoginHash(), routes: ['login'] }]),
  ];

  const isCurrent = (link) => link.routes?.includes(route.name) ?? false;

  // A soft shadow appears once the page scrolls under the sticky header.
  useEffect(() => {
    const update = () => setIsScrolled(window.scrollY > 8);

    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  // The cart badge pops when the count goes up, so an addition made far
  // down the page is still noticed in the header.
  useEffect(() => {
    if (previousCount.current !== null && itemCount > previousCount.current) {
      setIsBumping(true);
      const timer = window.setTimeout(() => setIsBumping(false), 520);
      previousCount.current = itemCount;
      return () => window.clearTimeout(timer);
    }

    previousCount.current = itemCount;
    return undefined;
  }, [itemCount]);

  useEffect(() => {
    if (!isMenuOpen && !isAccountOpen) {
      return;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsMenuOpen(false);
        setIsAccountOpen(false);
      }
    };

    const handlePointerDown = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) {
        setIsAccountOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isMenuOpen, isAccountOpen]);

  // A route change closes both menus.
  useEffect(() => {
    setIsMenuOpen(false);
    setIsAccountOpen(false);
  }, [route]);

  const handleSignOut = async () => {
    if (isSigningOut) {
      return;
    }

    setIsSigningOut(true);

    try {
      await signOut();
      setIsAccountOpen(false);
      navigate(buildHomeHash());
    } finally {
      setIsSigningOut(false);
    }
  };

  const accountLinks = isAuthenticated
    ? [
        { label: 'Account', href: buildAccountHash(), icon: <UserRound size={16} /> },
        ...(isCustomer
          ? [
              { label: 'My Orders', href: buildOrdersHash(), icon: <Package size={16} /> },
              {
                label: 'Prescriptions',
                href: buildPrescriptionsHash(),
                icon: <FileText size={16} />,
              },
            ]
          : []),
        ...(isReviewer
          ? [
              {
                label: 'Review queue',
                href: buildPharmacistPrescriptionsHash(),
                icon: <ClipboardList size={16} />,
              },
            ]
          : []),
        ...(isAdmin
          ? [
              {
                label: 'Admin dashboard',
                href: buildAdminDashboardHash(),
                icon: <LayoutDashboard size={16} />,
              },
            ]
          : []),
      ]
    : [];

  return (
    <>
      <div className="mc-announcement">
        <Container>
          <div className="mc-announcement__inner">
            <span className="mc-announcement__item">
              <Truck size={15} aria-hidden="true" />
              Free delivery on every order
            </span>
            <span className="mc-announcement__item mc-announcement__item--optional">
              <ShieldCheck size={15} aria-hidden="true" />
              Every prescription checked by a licensed pharmacist
            </span>
            <span className="mc-announcement__item mc-announcement__item--optional">
              <Phone size={15} aria-hidden="true" />
              <a className="mc-announcement__link" href="tel:+918000000000">
                24/7 pharmacist support
              </a>
            </span>
          </div>
        </Container>
      </div>

      <header className={'mc-header' + (isScrolled ? ' is-scrolled' : '')}>
        <Container>
          <div className="mc-header__inner">
            <a href="#/" aria-label="MediCare+ home">
              <Logo />
            </a>

            <SearchBox />

            <div className="mc-header__actions">
              {/* Staff never order, so the prescription shortcut is for
                  shoppers only. */}
              {!isAuthenticated || isCustomer ? (
                <a className="mc-header__rx" href={buildPrescriptionUploadHash()}>
                  <FileUp size={16} aria-hidden="true" />
                  Upload Rx
                </a>
              ) : null}

              {isAuthenticated && user ? (
                <div className="mc-account-menu" ref={accountRef}>
                  <button
                    className="mc-account-menu__trigger"
                    type="button"
                    aria-haspopup="true"
                    aria-expanded={isAccountOpen}
                    aria-controls={accountMenuId}
                    aria-label={'Account menu for ' + user.name}
                    onClick={() => setIsAccountOpen((open) => !open)}
                  >
                    <span className="mc-account-menu__avatar" aria-hidden="true">
                      {initialsOf(user.name)}
                    </span>
                    <span className="mc-account-menu__label">{user.name.split(' ')[0]}</span>
                    <ChevronDown
                      className="mc-account-menu__chevron"
                      size={16}
                      aria-hidden="true"
                    />
                  </button>

                  {isAccountOpen ? (
                    <div className="mc-account-menu__panel" id={accountMenuId}>
                      <div className="mc-account-menu__head">
                        <span className="mc-account-menu__name">{user.name}</span>
                        <span className="mc-account-menu__email">{user.email}</span>
                      </div>
                      <ul>
                        {accountLinks.map((link) => (
                          <li key={link.href}>
                            <a className="mc-account-menu__item" href={link.href}>
                              <span aria-hidden="true">{link.icon}</span>
                              {link.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                      <hr className="mc-account-menu__divider" />
                      <button
                        className="mc-account-menu__item mc-account-menu__item--danger"
                        type="button"
                        onClick={() => void handleSignOut()}
                        disabled={isSigningOut}
                      >
                        <LogOut size={16} aria-hidden="true" />
                        {isSigningOut ? 'Signing out…' : 'Sign out'}
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <a
                  className="mc-icon-button"
                  href={buildLoginHash()}
                  aria-label="Sign in to your MediCare+ account"
                  title="Sign in"
                >
                  <UserRound size={18} aria-hidden="true" />
                </a>
              )}

              <a
                className="mc-cart-button"
                href={buildCartHash()}
                aria-label={'Your cart, ' + itemCount + ' item(s)'}
                aria-current={route.name === 'cart' ? 'page' : undefined}
              >
                <span className="mc-cart-button__icon" aria-hidden="true">
                  <ShoppingBag size={18} />
                  {itemCount > 0 ? (
                    <span className={'mc-icon-button__badge' + (isBumping ? ' is-bumping' : '')}>
                      {itemCount}
                    </span>
                  ) : null}
                </span>
                <span className="mc-cart-button__label" aria-hidden="true">
                  Cart
                </span>
              </a>
              <button
                className="mc-icon-button mc-header__menu-toggle"
                type="button"
                aria-expanded={isMenuOpen}
                aria-controls={mobileNavId}
                aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
                onClick={() => setIsMenuOpen((open) => !open)}
              >
                {isMenuOpen ? (
                  <X size={18} aria-hidden="true" />
                ) : (
                  <Menu size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </Container>

        <nav className="mc-header__nav" aria-label="Primary">
          <Container>
            <div className="mc-header__nav-row">
              <CategoryMenu routeKey={route.hash} />
              <ul className="mc-header__nav-list">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      className="mc-header__nav-link"
                      href={link.href}
                      aria-current={isCurrent(link) ? 'page' : undefined}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
              <a className="mc-header__help" href="tel:+918000000000">
                <span className="mc-header__help-icon" aria-hidden="true">
                  <Phone size={15} />
                </span>
                <span>
                  <span className="mc-header__help-label">24/7 pharmacist</span>
                  <span className="mc-header__help-value">+91 80000 00000</span>
                </span>
              </a>
            </div>
          </Container>
        </nav>

        {isMenuOpen ? (
          <nav id={mobileNavId} className="mc-mobile-nav" aria-label="Mobile">
            <Container>
              <ul className="mc-mobile-nav__list">
                {navLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      className="mc-mobile-nav__link"
                      href={link.href}
                      aria-current={isCurrent(link) ? 'page' : undefined}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
                {isAuthenticated ? (
                  <li>
                    <a
                      className="mc-mobile-nav__link"
                      href={buildAccountHash()}
                      aria-current={route.name === 'account' ? 'page' : undefined}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      Account
                    </a>
                  </li>
                ) : null}
              </ul>
              <p className="mc-mobile-nav__heading">Shop by category</p>
              <ul className="mc-mobile-nav__categories">
                {CATEGORIES.map((category) => {
                  const Icon = category.icon;

                  return (
                    <li key={category.id}>
                      <a
                        className="mc-mobile-nav__category"
                        href={buildCatalogHash({ category: category.id })}
                        onClick={() => setIsMenuOpen(false)}
                      >
                        <Icon size={16} aria-hidden="true" />
                        {category.name}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </Container>
          </nav>
        ) : null}
      </header>
    </>
  );
}
