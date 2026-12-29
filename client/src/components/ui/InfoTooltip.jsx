import { LuCircleHelp } from "react-icons/lu";
import Hint from "./Hint";

const InfoTooltip = ({ text }) => (
  <Hint text={text}>
    <span
      role="img"
      tabIndex={0}
      aria-label="More information"
      className="inline-flex items-center justify-center w-4 h-4 border border-[var(--line-2)] text-[var(--ink-3)] hover:text-[var(--ink)] hover:border-[var(--line-strong)] transition-colors cursor-help focus:outline-none focus-visible:border-[var(--focus)]"
    >
      <LuCircleHelp className="w-3 h-3" />
    </span>
  </Hint>
);

export default InfoTooltip;
