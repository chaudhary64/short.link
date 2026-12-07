import { useEffect, useRef } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { registerLenis } from "./scroll";

/**
 * Lenis on the marketing page, and only there: the instance is created when
 * the home page mounts and destroyed when it unmounts, so the app's own
 * scrolling is never touched.
 *
 * The returned ref is what the page's anchor scrolling uses — Lenis owns the
 * scroll position while it runs, and its stylesheet turns native smooth
 * scrolling off, so `window.scrollTo` would jump.
 */
export default function useLenis() {
  const lenisRef = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lenis = new Lenis({
      // Lenis drives its own requestAnimationFrame loop (v1.1.9+), so the page
      // never has to hand it one.
      autoRaf: true,
      /* A fixed catch-up, not an exponential one. Lenis's default lerp of 0.1
         leaves a long tail: a single wheel tick is still creeping a second
         later, and every scroll-linked thing on the page - the pinned stages,
         the reveals, the step ring - is still moving while the reader has
         stopped. That reads as lag, not as smoothness. A duration puts a hard
         end on it. */
      duration: 0.65,
      easing: (t) => 1 - (1 - t) ** 3,
      // Anchor links in the nav and the hero pill animate instead of jumping.
      anchors: true,
      // Smooth wheel scrolling is motion; honour the same preference the
      // page's animations do. Anchor scrolling still resolves immediately.
      smoothWheel: !reduced,
      syncTouch: false,
    });
    lenisRef.current = lenis;
    /* The footer's back-to-top button lives outside this page, so the live
       instance is published rather than kept in the ref alone. */
    registerLenis(lenis);

    return () => {
      registerLenis(null);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  return lenisRef;
}
