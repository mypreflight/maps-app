export type MapLayer = "runways" | "terminals" | "stands" | "gates";

export const MAP_LAYERS: MapLayer[] = ["runways", "terminals", "stands", "gates"];

export const DEFAULT_LAYERS: MapLayer[] = ["runways", "terminals", "stands"];

export const LAYER_NAMES: Record<MapLayer, string> = {
  runways: "Runways",
  terminals: "Terminals",
  stands: "Stands",
  gates: "Gates",
};
