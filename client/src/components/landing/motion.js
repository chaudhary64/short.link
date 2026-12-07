/* ==========================================================================
   Landing page motion tokens
   One curve and one grid of values, so the page moves as one system. Anything
   that reveals, slides or drifts on the landing page reads its timing here.
   The stylesheet keeps only interaction transitions (hover, press, focus,
   toggles), which is what the motion skill asks for.
   ========================================================================== */

/* expo-out: an ease-out curve, and the one every transition in the project
   already uses. */
export const EASE = [0.22, 1, 0.36, 1];

/* A block entering: hero chunks, a section's description, the link-ready card.
   Opacity and 12px of travel over 300ms, and nothing else: opacity and
   transform are the two properties that composite without a repaint, and a
   filter would re-rasterise the block on every frame. */
export const ENTER = 0.3;
export const ENTER_Y = 12;

/* A card or panel entering, which is larger than a line of copy and so takes
   slightly longer. */
export const PANEL = 0.35;

/* The headline's masked word rise. Longer than a block because each word
   travels a whole line height, which is more distance than 12px. */
export const RISE = 0.45;

/* Between the semantic chunks of one entrance (title, description, actions)
   and between the lines of a headline. */
export const STAGGER = 0.1;

/* Marquee pace, in pixels per second, whatever the strip ends up measuring. */
export const MARQUEE_SPEED = 60;
