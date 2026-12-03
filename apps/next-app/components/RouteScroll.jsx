'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Starts every new page at the top.
 *
 * The App Router keeps the scroll position when part of the new page is
 * already in the viewport (and it ignores the sticky header when it decides),
 * so a page could open halfway down. This component resets the position
 * whenever the path changes. A "/#section" link scrolls to its section
 * instead, and a change of query only (catalogue filters) keeps the position.
 * It mirrors useRouteScroll in the React storefront.
 */
export function RouteScroll() {
  const pathname = usePathname();
  const previousPath = useRef(null);

  useEffect(() => {
    const isFirstRender = previousPath.current === null;
    const pathChanged = previousPath.current !== pathname;

    previousPath.current = pathname;

    if (isFirstRender || !pathChanged) {
      return;
    }

    const sectionId = decodeURIComponent(window.location.hash.slice(1));

    if (sectionId) {
      document.getElementById(sectionId)?.scrollIntoView({ block: 'start' });
      return;
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}
