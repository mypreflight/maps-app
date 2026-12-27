import type { ComponentProps } from "react";
import { LayerSwitches } from "~/features/airport/components/Panel/LayerSwitches";

/** The filters on a wide screen, beside their button. They stay open while the map is used. */
export function FiltersMenu(switches: ComponentProps<typeof LayerSwitches>) {
  return (
    <section
      aria-label="Filters"
      className="absolute right-[calc(100%+0.625rem)] bottom-0 w-59 animate-in rounded-[1.75rem] border border-gray-200 bg-white p-3 duration-150 fade-in slide-in-from-right-1.5 motion-reduce:animate-none dark:border-gray-700 dark:bg-gray-900"
    >
      <h2 className="mx-1.5 mt-0.5 mb-2.5 text-[0.9375rem]/5 font-semibold text-gray-900 dark:text-white">Filters</h2>
      <LayerSwitches {...switches} />
    </section>
  );
}
