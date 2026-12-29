import Hint from "./Hint";

const StatusSwitch = ({
  status,
  onChange,
  disabled = false,
  className = "",
}) => {
  const isActive = status === "active";
  const label = isActive ? "Active" : "Paused";
  const action = isActive ? "Pause this link" : "Activate this link";

  const handleClick = () => {
    if (disabled) return;
    onChange(isActive ? "disabled" : "active");
  };

  return (
    <Hint text={disabled ? "Updating link status…" : action}>
      <button
        type="button"
        role="switch"
        aria-checked={isActive}
        aria-label={`Link status — ${label}`}
        onClick={handleClick}
        aria-disabled={disabled}
        className={`g-status ${className}`}
      >
        <span
          className={`g-sq ${isActive ? "g-sq-active" : "g-sq-paused"}`}
          aria-hidden
        />
        <span>{label}</span>
      </button>
    </Hint>
  );
};

export default StatusSwitch;
