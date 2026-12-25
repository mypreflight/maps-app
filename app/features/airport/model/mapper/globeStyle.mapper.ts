import type { AirportMarker } from "~/features/airport/model/airport.model";
import { isFlagship } from "~/features/airport/model/calculation/airportSearch.calculation";
import { GLOBE_FLATTENS_FROM_ZOOM, GLOBE_IS_FLAT_FROM_ZOOM } from "~/features/airport/model/mapProjection.model";
import { toMapLibreZoom } from "~/shared/lib/basemapZoom";
import { composeGlobeStyle, type GlobeStyle, pointSource } from "~/shared/lib/globeStyle";
import type { BasemapStyles, BasemapTheme } from "~/shared/lib/versatilesBasemap";

export const AIRPORT_DOTS = "airport-dots";

/** The dots of `airport-markers.css`, 10.5 px across with their line, drawn by the globe so that its far side hides them. */
const DOTS: Record<BasemapTheme, { paper: string; ink: string }> = {
  light: { paper: "#ffffff", ink: "#4b5563" },
  dark: { paper: "#111827", ink: "#9ca3af" },
};
const HOVERED = "#6875f5";
const LINE_WIDTH = 1.5;
const RADIUS = 10.5 / 2 - LINE_WIDTH;

export function globeStyle(styles: BasemapStyles, theme: BasemapTheme, airports: AirportMarker[]): GlobeStyle {
  const { paper, ink } = DOTS[theme];
  const dots = {
    ...pointSource(
      airports.map((airport) => ({
        position: [airport.location.latitude, airport.location.longitude],
        properties: { id: airport.id, isFlagship: isFlagship(airport) },
      })),
    ),
    promoteId: "id",
  };
  return {
    ...composeGlobeStyle(styles[theme], {
      sources: { [AIRPORT_DOTS]: dots },
      layers: [
        {
          id: AIRPORT_DOTS,
          type: "circle",
          source: AIRPORT_DOTS,
          paint: {
            "circle-radius": RADIUS,
            "circle-color": ["case", ["get", "isFlagship"], ink, paper],
            "circle-stroke-color": ["case", ["boolean", ["feature-state", "isHovered"], false], HOVERED, ink],
            "circle-stroke-width": LINE_WIDTH,
          },
        },
      ],
    }),
    projection: {
      type: [
        "interpolate",
        ["linear"],
        ["zoom"],
        toMapLibreZoom(GLOBE_FLATTENS_FROM_ZOOM),
        "vertical-perspective",
        toMapLibreZoom(GLOBE_IS_FLAT_FROM_ZOOM),
        "mercator",
      ],
    },
  };
}
