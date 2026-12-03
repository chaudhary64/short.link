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
