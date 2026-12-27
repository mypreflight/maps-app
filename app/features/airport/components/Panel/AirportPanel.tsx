import { type ReactNode, useEffect, useRef } from "react";
import { twMerge } from "tailwind-merge";
import { SheetHandle } from "~/features/airport/components/Map/SheetHandle";
import type { PanelView } from "~/features/airport/model/panelView.model";
import { useSheetDrag } from "~/shared/ui/Sheet/useSheetDrag";

type Props = {
  /** The search, at the top of the panel, or of the screen on a phone. */
  header: ReactNode;
  /** The airport's name, or null for a sheet about something else, which can't be hidden. */
  summary: ReactNode;
  /** What floats over the map on a phone, above the sheet when there is one. */
  controls: ReactNode;
  /** Whether there is a sheet, or a card on a wide screen. Without one the map has the whole screen. */
  hasSheet: boolean;
  /** On a wide screen the search hangs its results from the capsule, in place of the airport. */
  hasResults: boolean;
  view: PanelView;
  onViewChange: (view: PanelView) => void;
  /** What a phone's sheet shows in place of the airport while the view is `filters`. */
  filters?: ReactNode;
  /** On a phone the search takes the whole screen, with the panel's contents as its results. */
  isSearchOpen: boolean;
  children: ReactNode;
};

const RESULTS =
  "fixed inset-x-0 top-[calc(var(--safe-top)+4rem)] bottom-0 z-10 overflow-y-auto overscroll-contain pb-(--safe-bottom) animate-in fade-in fill-mode-backwards delay-75 duration-200 motion-reduce:animate-none md:hidden";
const PAGE = "[grid-area:1/1] min-w-0 transition-[opacity,visibility] duration-[180ms] motion-reduce:transition-none";
/** In view however far down a long tab is scrolled, and the tab is still there afterwards. */
const FILTERS = "sticky top-0 h-full max-h-[62dvh] md:hidden";
const PAGE_AWAY = "max-md:invisible max-md:opacity-0";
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

/** The search with a card under it on a wide map. On a phone, a sheet that rises from the bottom edge, with the search at the top. */
export function AirportPanel({
  header,
  summary,
  controls,
  hasSheet,
  hasResults,
  view,
  onViewChange,
  filters = null,
  isSearchOpen,
  children,
}: Props) {
  const body = useRef<HTMLDivElement>(null);
  const isUp = hasSheet && view !== "hidden";
  const { onClick: toggle, ...pull } = useSheetDrag(body, isUp, (isShown) =>
    onViewChange(isShown ? "airport" : "hidden"),
  );
  const isFiltering = view === "filters" && filters !== null;
  useSearchColour(isSearchOpen);

  return (
    <aside
      aria-label="Airports"
      className={twMerge(
        "contents select-none md:pointer-events-none md:absolute md:top-[calc(var(--safe-top)+1.25rem)] md:left-5 md:z-20 md:flex md:max-h-[calc(100dvh-var(--safe-top)-4rem)] md:w-100 md:select-auto md:flex-col md:gap-2",
        hasResults && "md:gap-0",
      )}
    >
      {header}
      <div
        className={twMerge(
          "absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-[1.625rem] border-t border-gray-200 bg-white pb-(--safe-bottom) transition-[padding,border-color] md:pointer-events-auto md:static md:min-h-0 md:animate-in md:overflow-hidden md:rounded-[1.75rem] md:border md:pb-0 md:fade-in motion-reduce:animate-none dark:border-gray-700 dark:bg-gray-900",
          SETTLE,
          !hasSheet && "max-md:border-transparent max-md:pb-0",
          hasResults && "md:animate-none md:rounded-t-none md:border-t-0",
          !hasSheet && !hasResults && "md:hidden",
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
        {hasSheet && summary !== null && !isSearchOpen && <SheetHandle view={view} onClick={toggle} {...pull} />}
        <div aria-hidden className={twMerge("search-ground md:hidden", isSearchOpen && "search-ground-open")} />
        <div
          ref={body}
          inert={isSearchOpen}
          className={twMerge(
            "grid max-h-[62dvh] min-h-0 overflow-y-auto overscroll-contain rounded-t-[1.625rem] md:visible! md:block md:h-auto! md:max-h-none md:rounded-none",
            !isUp && "max-md:h-0",
          )}
        >
          <div className={twMerge(PAGE, isFiltering && PAGE_AWAY)}>
            {summary !== null && (
              <div className="relative">
                {summary}
                <div aria-hidden className="absolute inset-0 touch-none md:hidden" {...pull} />
              </div>
            )}
            {!isSearchOpen && children}
          </div>
          {filters !== null && <div className={twMerge(PAGE, FILTERS, !isFiltering && PAGE_AWAY)}>{filters}</div>}
        </div>
        {isSearchOpen && <div className={RESULTS}>{children}</div>}
      </div>
    </aside>
  );
}
