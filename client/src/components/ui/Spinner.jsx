import { LuLoaderCircle } from "react-icons/lu";

/* One pending-action icon for every button, menu item and inline status.

   Decorative by design: the control that owns it is already disabled and its
   label names the operation ("Sending…", "Deleting…"), so the icon must not be
   announced twice. */
const Spinner = ({ size = 16, className = "" }) => (
  <LuLoaderCircle
    size={size}
    className={`animate-spin shrink-0 ${className}`.trim()}
    aria-hidden="true"
  />
);

export default Spinner;
