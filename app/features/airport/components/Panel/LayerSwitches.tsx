import { Checkbox } from "flowbite-react";
import { useId } from "react";
import type { LayerCounts } from "~/features/airport/model/calculation/layerCounts.calculation";
import { LAYER_NAMES, MAP_LAYERS, type MapLayer } from "~/features/airport/model/mapLayer.model";

type Props = {
  counts: LayerCounts;
  layers: MapLayer[];
  onChange: (layers: MapLayer[]) => void;
};

export function LayerSwitches({ counts, layers, onChange }: Props) {
  const id = useId();
  const toggle = (layer: MapLayer) =>
    onChange(layers.includes(layer) ? layers.filter((shown) => shown !== layer) : [...layers, layer]);

  return (
    <fieldset className="grid grid-cols-2 gap-x-4 md:grid-cols-1">
      <legend className="sr-only pb-1 text-xs text-gray-500 md:not-sr-only dark:text-gray-400">On the map</legend>
      {MAP_LAYERS.map((layer) => (
        <label
          key={layer}
          htmlFor={`${id}-${layer}`}
          className="-mx-2 flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-sm hover:bg-gray-100 md:min-h-9 md:pointer-coarse:min-h-11 dark:hover:bg-gray-800"
        >
          <Checkbox
            id={`${id}-${layer}`}
            color="indigo"
            checked={layers.includes(layer)}
            onChange={() => toggle(layer)}
          />
          <span className="flex-1 text-gray-900 dark:text-white">{LAYER_NAMES[layer]}</span>
          <span className="font-mono font-medium text-gray-500 dark:text-gray-400">{counts[layer]}</span>
        </label>
      ))}
    </fieldset>
  );
}
