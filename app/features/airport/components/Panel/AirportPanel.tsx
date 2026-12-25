import { type ReactNode, useEffect, useRef } from "react";
import { twMerge } from "tailwind-merge";
import { useSheetDrag } from "~/shared/ui/Sheet/useSheetDrag";

type Props = {
  /** The search, at the top of the panel, or of the screen on a phone. */
  header: ReactNode;
  /** What the sheet shows on a phone even when it is folded, or null for a sheet that doesn't fold. */
  summary: ReactNode;
  /** What floats over the map on a phone, above the sheet when there is one. */
  controls: ReactNode;
  fillsHeight: boolean;
  /** Whether a phone has a sheet at all. Without one the map has the whole screen. */
  hasSheet: boolean;
  isExpanded: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  /** On a phone the search takes the whole screen, with the panel's contents as its results. */
  isSearchOpen: boolean;
  children: ReactNode;
};

const RESULTS =
  "max-md:fixed max-md:inset-x-0 max-md:top-[calc(var(--safe-top)+4rem)] max-md:bottom-0 max-md:z-10 max-md:visible! max-md:h-auto! max-md:max-h-none max-md:pb-(--safe-bottom) max-md:animate-in max-md:fade-in max-md:fill-mode-backwards max-md:delay-75 max-md:duration-200 motion-reduce:animate-none";
const SETTLE = "duration-[360ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none";

/** Gives the strip under the clock the colour of the open search: base.css paints it, and some phones read theme-color. */
function useSearchColour(isSearchOpen: boolean) {
  useEffect(() => {
    if (!isSearchOpen) return;
    const page = document.documentElement;
    const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const colours = metas.map((meta) => meta.content);
    page.toggleAttribute("data-searching", true);
    for (const meta of metas) meta.content = page.classList.contains("dark") ? "#030712" : "#f3f4f6";
    return () => {
      page.removeAttribute("data-searching");
      for (const [index, meta] of metas.entries()) meta.content = colours[index];
    };
  }, [isSearchOpen]);
}

/** A card beside a wide map. On a phone, a sheet that rises from the bottom edge, with the search at the top. */
export function AirportPanel({
  header,
  summary,
  controls,
  fillsHeight,
  hasSheet,
  isExpanded,
  onExpandedChange,
  isSearchOpen,
  children,
}: Props) {
  const body = useRef<HTMLDivElement>(null);
  const drag = useSheetDrag(body, isExpanded, onExpandedChange);
  useSearchColour(isSearchOpen);

  return (
    <aside
      aria-label="Airports"
      className={twMerge(
        "contents select-none md:absolute md:top-[calc(var(--safe-top)+1rem)] md:left-4 md:z-20 md:flex md:max-h-[calc(100dvh-var(--safe-top)-2rem)] md:w-[344px] md:select-auto md:flex-col md:overflow-hidden md:rounded-xl md:border md:border-gray-200 md:bg-white md:dark:border-gray-700 md:dark:bg-gray-900",
        fillsHeight && "md:bottom-4",
      )}
    >
      {header}
      <div
        className={twMerge(
          "absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-[1.625rem] border-t border-gray-200 bg-white pb-(--safe-bottom) transition-[padding,border-color] md:contents dark:border-gray-700 dark:bg-gray-900",
          SETTLE,
          !hasSheet && "max-md:border-transparent max-md:pb-0",
        )}
      >
        <div
          className={twMerge(
            "pointer-events-none absolute inset-x-0 bottom-full transition-[padding] md:hidden",
            SETTLE,
            !hasSheet && "pb-(--safe-bottom)",
          )}
        >
          {controls}
        </div>
        <div aria-hidden className={twMerge("search-ground md:hidden", isSearchOpen && "search-ground-open")} />
        <div
          inert={!hasSheet || isSearchOpen}
          className={twMerge(
            "grid shrink-0 grid-rows-[1fr] transition-[grid-template-rows,visibility] md:block",
            SETTLE,
            (!hasSheet || summary === null) && "max-md:invisible max-md:grid-rows-[0fr]",
          )}
        >
          <div className="relative min-h-0 max-md:overflow-hidden">
            <button
              type="button"
              aria-expanded={isExpanded}
              aria-label={isExpanded ? "Fold the sheet" : "Unfold the sheet"}
              className="absolute inset-0 touch-none rounded-t-[1.625rem] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-indigo-500 md:hidden"
              {...drag}
            >
              <span className="absolute top-2 left-1/2 h-[5px] w-9 -translate-x-1/2 rounded-full bg-gray-300 dark:bg-gray-600" />
            </button>
            <div className="pointer-events-none relative max-md:pt-5 md:pointer-events-auto [&_:is(a,button)]:pointer-events-auto">
              {summary}
            </div>
          </div>
        </div>
        <div
          ref={body}
          className={twMerge(
            "max-h-[62dvh] min-h-0 overflow-y-auto overscroll-contain md:visible! md:h-auto! md:max-h-none md:flex-1",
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
