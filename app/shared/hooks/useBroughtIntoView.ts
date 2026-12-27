import { type RefObject, useEffect, useRef } from "react";

/** Scrolls to the element and focuses it whenever it is asked for: with a new value each time, or null for never. */
export function useBroughtIntoView(askedFor: string | null): RefObject<HTMLElement | null> {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (askedFor === null) {
      return;
    }
    const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView({ block: "center", behavior: isStill ? "auto" : "smooth" });
  }, [askedFor]);

  return ref;
}
