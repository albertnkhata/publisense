import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { useMediaQuery } from '../lib/useMediaQuery';

/*
 * Small motion helpers for the /teams landing page. No animation library: CSS
 * does the moving (transform and opacity only, see teams.css), these hooks only
 * decide *when*. Every one of them is a no-op under prefers-reduced-motion.
 */

export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

export function useReducedMotion(): boolean {
  return useMediaQuery(REDUCED_MOTION);
}

const hasIO = () => typeof window !== 'undefined' && typeof window.IntersectionObserver === 'function';

/** True while `ref` is (roughly) on screen. Without IntersectionObserver it stays true. */
export function useInView<T extends Element>(ref: RefObject<T | null>, rootMargin = '0px'): boolean {
  const [inView, setInView] = useState(!hasIO());
  useEffect(() => {
    const el = ref.current;
    if (!el || !hasIO()) return;
    const io = new IntersectionObserver((entries) => {
      const e = entries[0];
      if (e) setInView(e.isIntersecting);
    }, { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return inView;
}

/** True while the tab is visible, so loops stop in background tabs. */
export function usePageVisible(): boolean {
  const [visible, setVisible] = useState(typeof document === 'undefined' || document.visibilityState !== 'hidden');
  useEffect(() => {
    const on = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return visible;
}

/**
 * Fade-and-rise on scroll. Every `.tm-reveal` inside the returned ref gets
 * `.is-in` once it scrolls into view (one-shot). Stagger comes from the `--i`
 * custom property set on each item. Reduced motion and missing IO: shown at once.
 */
export function useReveal<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>('.tm-reveal'));
    if (reduced || !hasIO()) {
      items.forEach((el) => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [reduced]);
  return ref;
}

/** True once the page has scrolled past `threshold` px (the frosted nav). */
export function useScrolledPast(threshold = 20): boolean {
  const [past, setPast] = useState(false);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      setPast(window.scrollY > threshold);
    };
    const on = () => {
      if (!frame) frame = window.requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', on, { passive: true });
    return () => {
      window.removeEventListener('scroll', on);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [threshold]);
  return past;
}

/**
 * Pointer-following spotlight for cards. Returns an onPointerMove handler that
 * writes --mx / --my on the hovered card (CSS custom properties, so no inline
 * styles), and only on fine pointers.
 */
export function useSpotlight() {
  const fine = useMediaQuery('(pointer: fine)');
  const reduced = useReducedMotion();
  return useCallback(
    (e: ReactPointerEvent<HTMLElement>) => {
      if (!fine || reduced) return;
      const el = e.currentTarget;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    },
    [fine, reduced],
  );
}

/**
 * Adds `.tm-paused` to the element while it is off screen, so its CSS loops
 * (marquee, glow drift) stop painting when nobody can see them.
 */
export function usePauseOffscreen<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  const inView = useInView(ref, '80px');
  useEffect(() => {
    ref.current?.classList.toggle('tm-paused', !inView);
  }, [inView]);
  return ref;
}
