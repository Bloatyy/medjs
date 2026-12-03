import { useEffect, useRef } from 'react';

/** True for an in-page section link such as "#about" (not a "#/route"). */
function sectionIdOf(hash) {
  if (!hash || hash === '#' || hash.startsWith('#/')) {
    return null;
  }

  return decodeURIComponent(hash.slice(1)) || null;
}

/**
 * Puts the scroll position where the customer expects it after navigation.
 *
 * Hash routing keeps the document between "pages", so the browser would
 * otherwise leave a new page scrolled as far down as the previous one.
 *
 * - A new page (a different route path) starts at the top.
 * - A section link ("#how-it-works") scrolls to that section once the page
 *   that holds it has rendered, even when it was clicked on another page.
 * - A change of query only (catalogue filters) keeps the position.
 */
export function useRouteScroll(route) {
  const previousPath = useRef(null);

  useEffect(() => {
    const sectionId = sectionIdOf(route.hash);
    const isFirstRender = previousPath.current === null;
    const pathChanged = previousPath.current !== route.path;

    previousPath.current = route.path;

    if (sectionId) {
      // Wait one frame so the page that holds the section has rendered.
      const frame = window.requestAnimationFrame(() => {
        document.getElementById(sectionId)?.scrollIntoView({ block: 'start' });
      });

      return () => window.cancelAnimationFrame(frame);
    }

    if (pathChanged && !isFirstRender) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }

    return undefined;
  }, [route]);
}
