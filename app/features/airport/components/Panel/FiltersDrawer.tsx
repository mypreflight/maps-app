import type { ComponentProps } from "react";
import { LayerSwitches } from "~/features/airport/components/Panel/LayerSwitches";

type Props = ComponentProps<typeof LayerSwitches> & {
  onDone: () => void;
};

/** The filters on a phone. They take the airport's place in the sheet, so they cover none of the map. */
export function FiltersDrawer({ onDone, ...switches }: Props) {
  return (
    <section aria-label="Filters" className="flex h-full flex-col px-4 pt-2.5 pb-4.5">
      <div className="flex h-11 shrink-0 items-center justify-between">
        <h2 className="text-lg/6 font-bold text-gray-900 dark:text-white">Filters</h2>
        <button
          type="button"
          onClick={onDone}
          className="-mr-2 h-11 rounded-lg px-2 text-[0.9375rem] font-semibold text-indigo-600 active:opacity-50 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-indigo-400"
        >
          Done
        </button>
      </div>
      <LayerSwitches {...switches} className="mt-1 max-h-68 flex-1" />
    </section>
  );
}
