/* ==========================================================================
   Landing page motion tokens
   One curve and four durations, so the page moves as one system. Anything
   that reveals, slides or drifts on the landing page reads its timing here —
   the stylesheet keeps only interaction transitions (hover, focus, toggles).
   ========================================================================== */

/* expo-out: the same curve the stylesheet uses for its own transitions. */
export const EASE = [0.22, 1, 0.36, 1];

/* Headline line rise. Long, because the words travel a whole line height. */
export const RISE = 1.1;

/* Supporting copy and blocks. */
export const FADE = 0.9;

/* Pinned vignettes settling into place. */
export const SETTLE = 0.65;

/* Marquee pace, in pixels per second, whatever the strip ends up measuring. */
export const MARQUEE_SPEED = 60;

/* Between blocks that enter together but read in order (title, then its
   description; a 2x2 grid of cards). */
export const STAGGER = 0.1;

/* Where an entering block starts. */
export const ENTER_Y = 16;
