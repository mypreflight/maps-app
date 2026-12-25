import { Checkbox } from "flowbite-react";
import { useId } from "react";
import { twMerge } from "tailwind-merge";
import type { LayerCounts } from "~/features/airport/model/calculation/layerCounts.calculation";
import { LAYER_NAMES, MAP_LAYERS, type MapLayer } from "~/features/airport/model/mapLayer.model";

type Props = {
  counts: LayerCounts;
  layers: MapLayer[];
  onChange: (layers: MapLayer[]) => void;
};

/** On a phone each layer is a tile a thumb can't miss, tinted while the layer is on. */
const PHONE_TILE =
  "max-md:grid max-md:h-19 max-md:grid-cols-[1fr_auto] max-md:rounded-2xl max-md:bg-gray-100 max-md:px-2 max-md:py-2.5 max-md:text-gray-700 max-md:transition-[background-color,color,scale] max-md:duration-150 max-md:has-checked:bg-indigo-100 max-md:has-checked:text-indigo-800 max-md:active:scale-[0.96] motion-reduce:transition-none max-md:dark:bg-gray-800 max-md:dark:text-gray-200 max-md:dark:has-checked:bg-indigo-900/70 max-md:dark:has-checked:text-indigo-200";
const PHONE_CHECK =
  "max-md:order-2 max-md:size-4.5 max-md:rounded-full max-md:not-checked:bg-transparent max-md:border-gray-400 max-md:dark:text-indigo-500";
const WIDE_ROW =
  "md:-mx-2 md:flex md:min-h-9 md:items-center md:gap-2.5 md:rounded-lg md:px-2 md:text-sm md:hover:bg-gray-100 md:pointer-coarse:min-h-11 md:dark:hover:bg-gray-800";

export function LayerSwitches({ counts, layers, onChange }: Props) {
  const id = useId();
  const toggle = (layer: MapLayer) =>
    onChange(layers.includes(layer) ? layers.filter((shown) => shown !== layer) : [...layers, layer]);

  return (
    <fieldset className="grid grid-cols-2 gap-2 min-[22.5rem]:max-md:grid-cols-4 min-[22.5rem]:max-[24rem]:gap-1.5 md:grid-cols-1 md:gap-0">
      <legend className="sr-only pb-1 text-xs text-gray-500 md:not-sr-only dark:text-gray-400">On the map</legend>
      {MAP_LAYERS.map((layer) => (
        <label key={layer} htmlFor={`${id}-${layer}`} className={twMerge("cursor-pointer", PHONE_TILE, WIDE_ROW)}>
          <Checkbox
            id={`${id}-${layer}`}
            color="indigo"
            checked={layers.includes(layer)}
            onChange={() => toggle(layer)}
            className={PHONE_CHECK}
          />
          <span className="max-md:order-3 max-md:col-span-2 max-md:self-end max-md:text-xs/4.5 min-[24rem]:max-md:text-[0.8125rem]/4.5 max-md:font-semibold md:flex-1 md:text-gray-900 md:dark:text-white">
            {LAYER_NAMES[layer]}
          </span>
          <span className="font-mono font-medium max-md:order-1 max-md:text-[1.0625rem]/5 md:text-gray-500 md:dark:text-gray-400">
            {counts[layer]}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
