import { useEffect, useRef, useState } from "react";

const variantClasses = {
  success: "g-toast-success",
  error: "",
  warning: "g-toast-warning",
  info: "g-toast-info",
};

const ToastItem = ({ toast, onRemove }) => {
  const {
    id,
    variant = "info",
    title,
    message,
    duration = 4000,
    action,
  } = toast;
  const variantCls = variantClasses[variant] ?? variantClasses.info;
  const progressRef = useRef(null);
  const doneTimerRef = useRef(null);
  const [actionDone, setActionDone] = useState(false);

  useEffect(() => {
    const el = progressRef.current;
    if (!el) return;
    el.getBoundingClientRect();
    const raf = requestAnimationFrame(() => {
      el.style.transition = `width ${duration}ms linear`;
      el.style.width = "0%";
    });
    return () => cancelAnimationFrame(raf);
  }, [duration]);

  useEffect(() => () => clearTimeout(doneTimerRef.current), []);

  const handleAction = async () => {
    if (!action?.onClick) return;
    const result = await action.onClick();
    if (action.doneLabel && result !== false) {
      setActionDone(true);
      clearTimeout(doneTimerRef.current);
      doneTimerRef.current = setTimeout(() => setActionDone(false), 2000);
    }
  };

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`g-toast relative ${variantCls}`}
    >
      <div className="g-toast-content">
        {title && <p className="g-toast-title">{title}</p>}
        {message && <p className="g-toast-body">{message}</p>}
        {action && (
          <div className="g-toast-actions">
            <button
              type="button"
              className="ui-btn ui-btn--secondary ui-btn--sm"
              onClick={handleAction}
            >
              {actionDone ? action.doneIcon ?? action.icon : action.icon}
              {actionDone ? action.doneLabel : action.label}
            </button>
          </div>
        )}
      </div>
      <button
        onClick={() => onRemove(id)}
        aria-label="Dismiss notification"
        className="g-toast-close"
      >
        <svg
          className="w-3.5 h-3.5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
      <div
        ref={progressRef}
        style={{ width: "100%" }}
        className={`g-toast-progress ${variantCls}`}
      />
    </div>
  );
};

const MAX_VISIBLE = 4;

export const ToastContainer = ({ toasts, onRemove }) => {
  if (!toasts.length) return null;

  const visible = toasts.slice(-MAX_VISIBLE);
  const hiddenCount = toasts.length - visible.length;

  return (
    <div
      aria-label="Notifications"
      aria-live="polite"
      className="g-toast-region"
    >
      {hiddenCount > 0 && (
        <div className="text-center pointer-events-none">
          <span className="inline-block px-3 py-1 bg-[var(--surface-inverse)] text-[var(--ink-inverse)] text-[10px] font-semibold uppercase tracking-[0.12em]">
            +{hiddenCount} more notification{hiddenCount > 1 ? "s" : ""}
          </span>
        </div>
      )}
      {visible.map((t) => (
        <ToastItem key={t.id} toast={t} onRemove={onRemove} />
      ))}
    </div>
  );
};
