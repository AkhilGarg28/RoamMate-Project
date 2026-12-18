import { useEffect, useRef } from 'react';

/**
 * useReveal — scroll-reveal for the Midnight Atlas design system.
 *
 * Attach the returned ref to an element that also carries the global
 * `.reveal` class (see index.css). When the element enters the viewport
 * the hook adds `.reveal-visible`, letting CSS run the transition.
 * Stagger siblings with an inline `--reveal-delay` custom property.
 *
 * Safe by default: without IntersectionObserver, or when the user
 * prefers reduced motion, the element is revealed immediately.
 *
 * @param {IntersectionObserverInit} [options]
 * @returns {import('react').RefObject<HTMLElement>}
 */
export default function useReveal(options) {
  const ref = useRef(null);
  const optionsRef = useRef(options);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const revealNow = () => el.classList.add('reveal-visible');

    if (
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      revealNow();
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px', ...optionsRef.current }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return ref;
}
