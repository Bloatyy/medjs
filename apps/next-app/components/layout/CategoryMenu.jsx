'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, FileUp, LayoutGrid } from 'lucide-react';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { CATEGORIES } from '../home/content';

/**
 * The "Shop by category" mega menu of the navigation bar.
 *
 * A disclosure button (not a hover menu) so it works the same with a mouse,
 * a keyboard and a touch screen: Escape and a click outside close it. It
 * mirrors apps/react-app/src/components/layout/CategoryMenu.jsx and closes
 * whenever the path changes.
 */
export function CategoryMenu() {
  const routeKey = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef(null);
  const panelId = useId();

  useEffect(() => {
    setIsOpen(false);
  }, [routeKey]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isOpen]);

  return (
    <div className="mc-mega" ref={rootRef}>
      <button
        className="mc-mega__trigger"
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
      >
        <LayoutGrid size={16} aria-hidden="true" />
        Shop by category
        <ChevronDown className="mc-mega__chevron" size={15} aria-hidden="true" />
      </button>

      {isOpen ? (
        <div className="mc-mega__panel" id={panelId}>
          <ul className="mc-mega__grid">
            {CATEGORIES.map((category) => {
              const Icon = category.icon;

              return (
                <li key={category.id}>
                  <Link
                    className="mc-mega__item"
                    href={'/catalog?category=' + category.id}
                    onClick={() => setIsOpen(false)}
                  >
                    <span className="mc-mega__icon" aria-hidden="true">
                      <Icon size={20} />
                    </span>
                    <span>
                      <span className="mc-mega__name">{category.title}</span>
                      <span className="mc-mega__text">{category.description}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mc-mega__promo">
            <span className="mc-mega__promo-icon" aria-hidden="true">
              <FileUp size={22} />
            </span>
            <span className="mc-mega__promo-title">Have a prescription?</span>
            <span className="mc-mega__promo-text">
              Upload it and a pharmacist prepares your order.
            </span>
            <Link
              className="mc-mega__promo-link"
              href="/prescriptions/upload"
              onClick={() => setIsOpen(false)}
            >
              Upload now <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link className="mc-mega__all" href="/catalog" onClick={() => setIsOpen(false)}>
              Browse all medicines
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
