import { Checkbox } from "flowbite-react";
import { useId } from "react";
import type { LayerCounts } from "~/features/airport/model/calculation/layerCounts.calculation";
import { LAYER_NAMES, MAP_LAYERS, type MapLayer } from "~/features/airport/model/mapLayer.model";

type Props = {
  counts: LayerCounts;
  layers: MapLayer[];
  onChange: (layers: MapLayer[]) => void;
};

/** Each layer is a tile a thumb can't miss, tinted while the layer is on. */
const TILE =
  "grid h-19 cursor-pointer grid-cols-[1fr_auto] rounded-2xl bg-gray-100 px-2 py-2.5 text-gray-700 transition-[background-color,color,scale] duration-150 active:scale-[0.96] hover:bg-gray-200 has-checked:bg-indigo-100 has-checked:text-indigo-800 has-checked:hover:bg-indigo-200 motion-reduce:transition-none dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 dark:has-checked:bg-indigo-900/70 dark:has-checked:text-indigo-200 dark:has-checked:hover:bg-indigo-900";
const CHECK =
  "order-2 size-4.5 cursor-pointer rounded-full border-gray-400 not-checked:bg-transparent dark:text-indigo-500 dark:not-checked:bg-transparent";

export function LayerSwitches({ counts, layers, onChange }: Props) {
  const id = useId();
  const toggle = (layer: MapLayer) =>
    onChange(layers.includes(layer) ? layers.filter((shown) => shown !== layer) : [...layers, layer]);

  return (
    <fieldset className="grid grid-cols-2 gap-2 min-[22.5rem]:max-[24rem]:gap-1.5 min-[22.5rem]:grid-cols-4">
      <legend className="sr-only">On the map</legend>
      {MAP_LAYERS.map((layer) => (
        <label key={layer} htmlFor={`${id}-${layer}`} className={TILE}>
          <Checkbox
            id={`${id}-${layer}`}
            color="indigo"
            checked={layers.includes(layer)}
            onChange={() => toggle(layer)}
            className={CHECK}
          />
          <span className="order-3 col-span-2 self-end text-xs/4.5 font-semibold min-[24rem]:text-[0.8125rem]/4.5">
            {LAYER_NAMES[layer]}
          </span>
          <span className="order-1 font-mono text-[1.0625rem]/5 font-medium">{counts[layer]}</span>
        </label>
      ))}
    </fieldset>
  );
}
