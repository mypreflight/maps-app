import type { ComponentProps } from "react";
import { LuChevronDown } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import type { PanelView } from "~/features/airport/model/panelView.model";

type Props = ComponentProps<"button"> & {
  view: PanelView;
};

const LABELS: Record<PanelView, string> = {
  airport: "Hide the airport",
  filters: "Hide the filters",
  hidden: "Show the airport",
};

/** The half circle on a phone's sheet, under the buttons over the map. It hides the sheet, and is what stays of it. */
export function SheetHandle({ view, ...button }: Props) {
  return (
    <button
      type="button"
      aria-label={LABELS[view]}
      aria-expanded={view !== "hidden"}
      className="group absolute -top-9 right-3 z-1 h-13 w-12 animate-in touch-none rounded-t-full text-gray-700 fade-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 md:hidden dark:text-gray-200"
      {...button}
    >
      <svg aria-hidden viewBox="0 0 48 42" fill="none" className="absolute inset-x-0 top-0">
        <path d="M.5 37V24a23.5 23.5 0 0 1 47 0v16L36 42 .5 37Z" className="fill-white dark:fill-gray-900" />
        <path d="M.5 36.5V24a23.5 23.5 0 0 1 47 0v16" className="stroke-gray-200 dark:stroke-gray-700" />
      </svg>
      <LuChevronDown
        aria-hidden
        className={twMerge(
          "absolute top-2.5 left-3.25 size-5.5 transition-transform duration-[360ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          view === "hidden" && "rotate-180",
        )}
      />
    </button>
  );
}
