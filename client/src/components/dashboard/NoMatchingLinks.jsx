import { StatePanel } from "../ui/StatePanel";

export default function NoMatchingLinks({ onClear }) {
  return (
    <StatePanel
      kind="search"
      title="No matching links"
      body="Try another short URL or destination, or clear the filters to see all your links."
      action={
        <button
          type="button"
          className="ui-btn ui-btn--secondary"
          onClick={onClear}
        >
          Clear filters
        </button>
      }
    />
  );
}
