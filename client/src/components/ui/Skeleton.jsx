/* A placeholder block for content that is still loading.

   Geometry is passed in explicitly so each surface keeps the real dimensions
   of what it replaces and the swap to content does not move anything. The
   pulse itself lives in .skeleton (styles/primitives/feedback.css), which also
   honours prefers-reduced-motion. Decorative: the region that owns it carries
   aria-busy. */
const Skeleton = ({ width, height, radius, className = "", style }) => (
  <div
    className={`skeleton ${className}`.trim()}
    style={{ width, height, borderRadius: radius, ...style }}
    aria-hidden="true"
  />
);

export default Skeleton;
