import { Checkbox } from "flowbite-react";
import { type ReactNode, useId } from "react";
import { LuConstruction } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import type { LayerCounts } from "~/features/airport/model/calculation/layerCounts.calculation";
import { LAYER_NAMES, MAP_LAYERS, type MapLayer } from "~/features/airport/model/mapLayer.model";

export type NotamClosuresSwitch = {
  /** Null while the NOTAMs could not be read. */
  count: number | null;
  isShown: boolean;
  onChange: (isShown: boolean) => void;
};

type Props = {
  counts: LayerCounts;
  layers: MapLayer[];
  onChange: (layers: MapLayer[]) => void;
  /** Left out for a visitor, who sees no closures. */
  notamClosures?: NotamClosuresSwitch;
  className?: string;
};

/** Each layer is a tile a thumb can't miss, tinted while the layer is on. */
const TILE =
  "grid min-h-19 cursor-pointer grid-cols-[1fr_auto] rounded-2xl bg-gray-100 p-2.5 text-gray-700 transition-[background-color,color,scale] duration-150 active:scale-[0.96] hover:bg-gray-200 has-checked:bg-indigo-100 has-checked:text-indigo-800 has-checked:hover:bg-indigo-200 motion-reduce:transition-none dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 dark:has-checked:bg-indigo-900/70 dark:has-checked:text-indigo-200 dark:has-checked:hover:bg-indigo-900";
const CHECK =
  "order-2 size-4.5 cursor-pointer rounded-full border-gray-400 not-checked:bg-transparent dark:text-indigo-500 dark:not-checked:bg-transparent";

type TileProps = {
  name: string;
  count: ReactNode;
  isShown: boolean;
  onToggle: () => void;
};

function Tile({ name, count, isShown, onToggle }: TileProps) {
  const id = useId();

  return (
    <label htmlFor={id} className={TILE}>
      <Checkbox id={id} color="indigo" checked={isShown} onChange={onToggle} className={CHECK} />
      <span className="order-3 col-span-2 self-end text-[0.8125rem]/4.5 font-semibold">{name}</span>
      <span className="order-1 font-mono text-[1.0625rem]/5 font-medium">{count}</span>
    </label>
  );
}

export function LayerSwitches({ counts, layers, onChange, notamClosures, className }: Props) {
  const toggle = (layer: MapLayer) =>
    onChange(layers.includes(layer) ? layers.filter((shown) => shown !== layer) : [...layers, layer]);

  return (
    <fieldset className={twMerge("grid auto-rows-fr grid-cols-2 gap-2", className)}>
      <legend className="sr-only">On the map</legend>
      {MAP_LAYERS.map((layer) => (
        <Tile
          key={layer}
          name={LAYER_NAMES[layer]}
          count={counts[layer]}
          isShown={layers.includes(layer)}
          onToggle={() => toggle(layer)}
        />
      ))}
      {notamClosures !== undefined && (
        <Tile
          name="NOTAM closures"
          count={notamClosures.count ?? <LuConstruction aria-hidden className="size-4.5" />}
          isShown={notamClosures.isShown}
          onToggle={() => notamClosures.onChange(!notamClosures.isShown)}
        />
      )}
    </fieldset>
  );
}
