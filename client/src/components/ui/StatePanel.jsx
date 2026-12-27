import { LuRotateCw, LuSearch, LuTriangleAlert } from "react-icons/lu";

export function StatePanel({
  title,
  body,
  action,
  kind = "empty",
  compact = false,
}) {
  const failed = kind === "error";
  const Heading = compact ? "h3" : "h2";
  return (
    <div className={compact ? "state-inline" : "state-panel"} data-kind={kind}>
      {kind === "empty" && !compact ? (
        <div className="state-stamp" aria-hidden="true">
          <img
            src="/examples/alpine-stamp.webp"
            width="420"
            height="280"
            alt=""
          />
        </div>
      ) : failed ? (
        <LuTriangleAlert className="state-icon" aria-hidden />
      ) : kind === "search" ? (
        <LuSearch className="state-icon" aria-hidden />
      ) : null}
      <div role={failed ? "alert" : "status"}>
        <Heading className="state-title">{title}</Heading>
        {body && <p className="empty-sub">{body}</p>}
      </div>
      {action}
    </div>
  );
}

export function LoadError({ title, onRetry, busy, compact = false }) {
  return (
    <StatePanel
      kind="error"
      compact={compact}
      title={title}
      body={
        compact
          ? null
          : "Check your connection and try again. If the problem continues, reload the page."
      }
      action={
        <button
          type="button"
          className="ui-btn ui-btn--secondary"
          onClick={() => onRetry()}
          disabled={busy}
        >
          <LuRotateCw size={15} aria-hidden />
          {busy ? "Retrying…" : "Try again"}
        </button>
      }
    />
  );
}
