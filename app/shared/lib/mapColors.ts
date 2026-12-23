export const PIN_COLOR = "#10b981";

export const FLIGHT_COLOR = "#6366f1";
export const RUNWAY_COLOR = "#64748b";

export type ChartPalette = {
  terminal: string;
  terminalEdge: string;
  runway: string;
  runwayEdge: string;
  runwayEdgeOpacity: number;
  paint: string;
  chevron: string;
  label: string;
  halo: string;
  standPatch: string;
  gatePatch: string;
  gateText: string;
};

export const CHART_PALETTES: Record<"light" | "dark", ChartPalette> = {
  light: {
    terminal: "#5f7b90",
    terminalEdge: "#3f5466",
    runway: "#33373b",
    runwayEdge: "#1c1f22",
    runwayEdgeOpacity: 0.55,
    paint: "#f8fafc",
    chevron: "#facc15",
    label: "#2f4256",
    halo: "#ffffff",
    standPatch: "#e6ebef",
    gatePatch: "#5f7b90",
    gateText: "#ffffff",
  },
  dark: {
    terminal: "#3b4b5d",
    terminalEdge: "#26323f",
    runway: "#4b5057",
    runwayEdge: "#0b0d0f",
    runwayEdgeOpacity: 0.8,
    paint: "#f8fafc",
    chevron: "#facc15",
    label: "#cbd5e1",
    halo: "#0b0e14",
    standPatch: "#2b3747",
    gatePatch: "#46586b",
    gateText: "#f1f5f9",
  },
};
