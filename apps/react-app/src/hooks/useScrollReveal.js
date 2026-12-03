import { useEffect } from 'react';

import { usePrefersReducedMotion } from './usePrefersReducedMotion';

const REVEAL_SELECTOR = '[data-reveal]';
const VISIBLE_CLASS = 'is-visible';

/** Collects the [data-reveal] elements in (and including) a subtree. */
function collectRevealTargets(node) {
  if (!(node instanceof HTMLElement)) {
    return [];
  }

  const targets = Array.from(node.querySelectorAll(REVEAL_SELECTOR));

  if (node.matches(REVEAL_SELECTOR)) {
    targets.unshift(node);
  }

  return targets.filter((target) => !target.classList.contains(VISIBLE_CLASS));
}

/**
 * Adds the "is-visible" class to every [data-reveal] element once it enters
 * the viewport. Elements are revealed immediately when the user prefers
 * reduced motion.
 *
 * Most revealed content (medicine cards in particular) is rendered only after
 * an API response arrives, long after the first effect ran. A
 * MutationObserver therefore picks up elements added later; without it those
 * elements would stay at opacity 0 forever.
 */
export function useScrollReveal(rootRef) {
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const root = rootRef?.current ?? document.body;
    const canAnimate = !prefersReducedMotion && typeof IntersectionObserver !== 'undefined';

    const intersectionObserver = canAnimate
      ? new IntersectionObserver(
          (entries, observer) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add(VISIBLE_CLASS);
                observer.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
        )
      : null;

    const track = (targets) => {
      targets.forEach((target) => {
        if (intersectionObserver) {
          intersectionObserver.observe(target);
        } else {
          target.classList.add(VISIBLE_CLASS);
        }
      });
    };

    track(Array.from(root.querySelectorAll(REVEAL_SELECTOR)));

    const mutationObserver =
      typeof MutationObserver === 'undefined'
        ? null
        : new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
              mutation.addedNodes.forEach((node) => track(collectRevealTargets(node)));
            });
          });

    mutationObserver?.observe(root, { childList: true, subtree: true });

    return () => {
      mutationObserver?.disconnect();
      intersectionObserver?.disconnect();
    };
  }, [prefersReducedMotion, rootRef]);
}
