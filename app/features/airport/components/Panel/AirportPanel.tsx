import { type ReactNode, useRef } from "react";
import { twMerge } from "tailwind-merge";
import { useSheetDrag } from "~/shared/ui/Sheet/useSheetDrag";

type Props = {
  /** The search, at the top of the panel, or of the screen on a phone. */
  header: ReactNode;
  /** What the sheet shows on a phone even when it is folded. */
  summary: ReactNode;
  /** What floats above the sheet on a phone. */
  controls: ReactNode;
  fillsHeight: boolean;
  isExpanded: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  /** On a phone the search takes the whole screen, with the panel's contents as its results. */
  isSearchOpen: boolean;
  children: ReactNode;
};

const RESULTS =
  "max-md:fixed max-md:inset-x-0 max-md:top-[calc(var(--safe-top)+3.75rem)] max-md:bottom-0 max-md:z-10 max-md:h-auto! max-md:max-h-none max-md:bg-white max-md:pb-(--safe-bottom) max-md:dark:bg-gray-900";

/** A card beside a wide map. On a phone, a sheet pulled up from the bottom edge, with the search at the top. */
export function AirportPanel({
  header,
  summary,
  controls,
  fillsHeight,
  isExpanded,
  onExpandedChange,
  isSearchOpen,
  children,
}: Props) {
  const body = useRef<HTMLDivElement>(null);
  const drag = useSheetDrag(body, isExpanded, onExpandedChange);

  return (
    <aside
      aria-label="Airports"
      className={twMerge(
        "contents select-none md:absolute md:top-[calc(var(--safe-top)+1rem)] md:left-4 md:z-20 md:flex md:max-h-[calc(100dvh-var(--safe-top)-2rem)] md:w-[344px] md:select-auto md:flex-col md:overflow-hidden md:rounded-xl md:border md:border-gray-200 md:bg-white md:dark:border-gray-700 md:dark:bg-gray-900",
        fillsHeight && "md:bottom-4",
      )}
    >
      {header}
      <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-2xl border-t border-gray-200 bg-white pb-(--safe-bottom) shadow-[0_-2px_12px_rgb(0_0_0/0.12)] md:contents dark:border-gray-700 dark:bg-gray-900">
        <div className="pointer-events-none absolute inset-x-0 bottom-full md:hidden">{controls}</div>
        <div className="relative shrink-0 pt-4 md:pt-0">
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-label={isExpanded ? "Fold the sheet" : "Unfold the sheet"}
            className="absolute inset-0 touch-none rounded-t-2xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-indigo-500 md:hidden"
            {...drag}
          >
            <span className="absolute top-2 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full bg-gray-300 dark:bg-gray-600" />
          </button>
          <div className="pointer-events-none relative md:pointer-events-auto [&_:is(a,button)]:pointer-events-auto">
            {summary}
          </div>
        </div>
        <div
          ref={body}
          className={twMerge(
            "max-h-[62dvh] min-h-0 overflow-y-auto overscroll-contain md:h-auto! md:max-h-none md:flex-1",
            !isExpanded && !isSearchOpen && "max-md:invisible",
            !isExpanded && "max-md:h-0",
            isSearchOpen && RESULTS,
          )}
        >
          {children}
        </div>
      </div>
    </aside>
  );
}
