/**
 * Scroll control for the marketing page.
 *
 * Lenis owns the scroll position while the landing page is mounted, and its
 * stylesheet turns native smooth scrolling off. A plain
 * `window.scrollTo({ behavior: "smooth" })` therefore fights the animation
 * loop: the native tween and Lenis's rAF both write `scrollTop`, and the call
 * arrives in visible chunks instead of one eased move. Anything that scrolls
 * the page has to go through the live instance, so useLenis registers it here.
 *
 * With no instance (Lenis still mounting, or a page that never creates one)
 * the native call is the correct fallback.
 */

let instance = null;

export const registerLenis = (lenis) => {
  instance = lenis;
};

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const scrollToY = (top, { immediate = false } = {}) => {
  if (instance) {
    instance.scrollTo(top, { immediate });
    return;
  }
  window.scrollTo({ top, behavior: immediate ? "auto" : "smooth" });
};

/** Back to top. Honours the same reduced-motion preference as the page. */
export const scrollToTop = () =>
  scrollToY(0, { immediate: prefersReducedMotion() });
