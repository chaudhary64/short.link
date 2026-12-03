import Spinner from "./Spinner.jsx";

/* The one way this app says "waiting" in words.

   Two shapes only, because the product only ever needs two:
   - default: inline next to a control or inside a status line;
   - centered: reserving the box the content will take, so the swap moves
     nothing (pass `height`).

   No live region of its own — the surface that owns the state already decides
   how it is announced, and a status region here would announce twice. */
const LoadingLabel = ({
  children = "Loading…",
  size = 14,
  centered = false,
  height,
  className = "",
}) => {
  const content = (
    <>
      {size !== null && <Spinner size={size} />}
      {children}
    </>
  );

  if (centered) {
    return (
      <div className={`ui-loading ui-loading--center ${className}`.trim()} style={{ height }}>
        {content}
      </div>
    );
  }

  return <span className={`ui-loading ${className}`.trim()}>{content}</span>;
};

export default LoadingLabel;
