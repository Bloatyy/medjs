'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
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

import { useAuth } from './auth/AuthContext';
import { useCart } from './cart/CartContext';
import { CATEGORIES } from './home/content';
import { CategoryMenu } from './layout/CategoryMenu';
import { SearchBox } from './layout/SearchBox';
import { LogoContent } from './Logo';

const BASE_LINKS = [
  { label: 'Home', href: '/', match: ['/'] },
  { label: 'Shop', href: '/catalog', match: ['/catalog', '/medicine'] },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Support', href: '/#support' },
];

/** Two letters for the avatar, from the account name. */
function initialsOf(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1] ?? '') : '';
  const letters = last ? first.charAt(0) + last.charAt(0) : first.slice(0, 2);

  return letters.toUpperCase() || '?';
}

function matches(pathname, link) {
  return (
    link.match?.some((prefix) =>
      prefix === '/' ? pathname === '/' : pathname === prefix || pathname.startsWith(prefix + '/'),
    ) ?? false
  );
}

export function SiteHeader() {
  const router = useRouter();
  const pathname = usePathname() ?? '/';
  const { status, user, signOut } = useAuth();
  const { itemCount } = useCart();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isBumping, setIsBumping] = useState(false);
  const accountRef = useRef(null);
  const previousCount = useRef(null);
  const mobileNavId = useId();
  const accountMenuId = useId();

  const isAuthenticated = status === 'authenticated' && user !== null;
  const isCustomer = user !== null && user.role === 'customer';

  // The account itself lives in the account menu; the bar keeps the links a
  // customer uses on every visit, so the journey is one click away.
  const navLinks = isAuthenticated
    ? [
        ...BASE_LINKS,
        { label: 'My Orders', href: '/orders', match: ['/orders', '/order'] },
        { label: 'Prescriptions', href: '/prescriptions', match: ['/prescriptions'] },
        ...(user.role === 'pharmacist'
          ? [{ label: 'Pharmacist Dashboard', href: '/pharmacist', match: ['/pharmacist'] }]
          : []),
        ...(user.role === 'admin'
          ? [{ label: 'Admin Console', href: '/admin', match: ['/admin'] }]
          : []),
      ]
    : [...BASE_LINKS, { label: 'Sign in', href: '/login', match: ['/login'] }];

  const accountLinks = isAuthenticated
    ? [
        { label: 'Account', href: '/account', icon: <UserRound size={16} /> },
        ...(isCustomer
          ? [
              { label: 'My Orders', href: '/orders', icon: <Package size={16} /> },
              { label: 'Prescriptions', href: '/prescriptions', icon: <FileText size={16} /> },
            ]
          : []),
        ...(user.role === 'pharmacist'
          ? [
              {
                label: 'Pharmacist Dashboard',
                href: '/pharmacist',
                icon: <ClipboardList size={16} />,
              },
            ]
          : []),
        ...(user.role === 'admin'
          ? [{ label: 'Admin Console', href: '/admin', icon: <LayoutDashboard size={16} /> }]
          : []),
      ]
    : [];

  // A soft shadow appears once the page scrolls under the sticky header.
  useEffect(() => {
    const update = () => setIsScrolled(window.scrollY > 8);

    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  // The cart badge pops when the count goes up.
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
  }, [pathname]);

  const handleSignOut = async () => {
    if (isSigningOut) {
      return;
    }

    setIsSigningOut(true);

    try {
      await signOut();
      setIsAccountOpen(false);
      router.push('/');
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <>
      <div className="mc-announcement">
        <div className="mc-container">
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
        </div>
      </div>

      <header className={'mc-header' + (isScrolled ? ' is-scrolled' : '')}>
        <div className="mc-container">
          <div className="mc-header__inner">
            <Link href="/" aria-label="MediCare+ home" className="mc-logo">
              <LogoContent />
            </Link>

            <SearchBox />

            <div className="mc-header__actions">
              {/* Staff never order, so the prescription shortcut is for
                  shoppers only. */}
              {!isAuthenticated || isCustomer ? (
                <Link className="mc-header__rx" href="/prescriptions/upload">
                  <FileUp size={16} aria-hidden="true" />
                  Upload Rx
                </Link>
              ) : null}

              {isAuthenticated ? (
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
                            <Link className="mc-account-menu__item" href={link.href}>
                              <span aria-hidden="true">{link.icon}</span>
                              {link.label}
                            </Link>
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
                <Link
                  className="mc-icon-button"
                  href="/login"
                  aria-label="Sign in to your MediCare+ account"
                  title="Sign in"
                >
                  <UserRound size={18} aria-hidden="true" />
                </Link>
              )}

              <Link
                className="mc-cart-button"
                href="/cart"
                aria-label={'Your cart, ' + itemCount + ' item(s)'}
                aria-current={pathname === '/cart' ? 'page' : undefined}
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
              </Link>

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
        </div>

        <nav className="mc-header__nav" aria-label="Primary">
          <div className="mc-container">
            <div className="mc-header__nav-row">
              <CategoryMenu />
              <ul className="mc-header__nav-list">
                {navLinks.map((link) => (
                  <li key={link.href + link.label}>
                    <Link
                      className="mc-header__nav-link"
                      href={link.href}
                      aria-current={matches(pathname, link) ? 'page' : undefined}
                    >
                      {link.label}
                    </Link>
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
          </div>
        </nav>

        {isMenuOpen ? (
          <nav id={mobileNavId} className="mc-mobile-nav" aria-label="Mobile">
            <div className="mc-container">
              <ul className="mc-mobile-nav__list">
                {navLinks.map((link) => (
                  <li key={link.href + link.label}>
                    <Link
                      className="mc-mobile-nav__link"
                      href={link.href}
                      aria-current={matches(pathname, link) ? 'page' : undefined}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                {isAuthenticated ? (
                  <li>
                    <Link
                      className="mc-mobile-nav__link"
                      href="/account"
                      aria-current={pathname === '/account' ? 'page' : undefined}
                      onClick={() => setIsMenuOpen(false)}
                    >
                      Account
                    </Link>
                  </li>
                ) : null}
              </ul>
              <p className="mc-mobile-nav__heading">Shop by category</p>
              <ul className="mc-mobile-nav__categories">
                {CATEGORIES.map((category) => {
                  const Icon = category.icon;

                  return (
                    <li key={category.id}>
                      <Link
                        className="mc-mobile-nav__category"
                        href={'/catalog?category=' + category.id}
                        onClick={() => setIsMenuOpen(false)}
                      >
                        <Icon size={16} aria-hidden="true" />
                        {category.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </nav>
        ) : null}
      </header>
    </>
  );
}
