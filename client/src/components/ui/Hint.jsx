import { useRef, useState } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";

export default function Hint({ text, children }) {
  const [open, setOpen] = useState(false);
  const showOnTap = useRef(false);

  if (!text) return children;

  return (
    <Tooltip.Root open={open} onOpenChange={setOpen}>
      <Tooltip.Trigger
        asChild
        onPointerDown={(event) => {
          // Radix closes on pointer down. Remember whether this tap should open it.
          showOnTap.current =
            event.pointerType === "touch" &&
            !open &&
            event.currentTarget.getAttribute("aria-haspopup") !== "dialog";
        }}
        onPointerCancel={() => {
          showOnTap.current = false;
        }}
        onClick={() => {
          if (showOnTap.current) setOpen(true);
          showOnTap.current = false;
        }}
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          className="g-hint"
          sideOffset={5}
          collisionPadding={10}
          hideWhenDetached
        >
          {text}
          <Tooltip.Arrow width={10} height={5} />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
