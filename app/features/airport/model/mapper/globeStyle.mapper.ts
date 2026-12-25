import type { DataDrivenPropertyValueSpecification, LayerSpecification, StyleImageInterface } from "maplibre-gl";
import { AerodromeType, type AirportMarker } from "~/features/airport/model/airport.model";
import {
  airportIcon,
  ICONS_ARE_GROWN_FROM_ZOOM,
  ICONS_GROW_FROM_ZOOM,
} from "~/features/airport/model/calculation/airportSignificance.calculation";
import { GLOBE_FLATTENS_FROM_ZOOM, GLOBE_IS_FLAT_FROM_ZOOM } from "~/features/airport/model/mapProjection.model";
import { toMapLibreZoom } from "~/shared/lib/basemapZoom";
import { composeGlobeStyle, type GlobeStyle, pointSource } from "~/shared/lib/globeStyle";
import type { BasemapStyles, BasemapTheme } from "~/shared/lib/versatilesBasemap";

type NumberInPaint = DataDrivenPropertyValueSpecification<number>;

type ColorInPaint = DataDrivenPropertyValueSpecification<string>;

/** The parts of an icon, in pixels, at one of its two widths. */
type IconMeasures = {
  /** From the middle to the inner edge of the line. */
  inside: number;
  line: number;
  core: number;
  disc: number;
};

export const AIRPORT_ICONS = "airport-icons";

/** The icons of `airport-markers.css`, drawn by the globe so that its far side hides them. Change the two together. */
const INKS: Record<BasemapTheme, { paper: string; ink: string }> = {
  light: { paper: "#ffffff", ink: "#4b5563" },
  dark: { paper: "#111827", ink: "#9ca3af" },
};
const HOVERED = "#6875f5";
const LINE_WIDTH = 1.5;
const DISC_EDGE = 0.8;

/**
 * MapLibre has no diamond, so it gets one as a distance field, which it can colour and draw a line around. In such a
 * picture the edge is where opacity is 0.75, and 8 px further out it is 0.
 */
export const DIAMOND_IMAGE = "airport-diamond";
const DIAMOND_SIZE = 24;
const DIAMOND_REACH = 2;
const FIELD_EDGE = 0.75;
const FIELD_PX = 8;

export function diamondImage(): Pick<StyleImageInterface, "width" | "height" | "data"> {
  const data = new Uint8ClampedArray(DIAMOND_SIZE * DIAMOND_SIZE * 4);
  const middle = (DIAMOND_SIZE - 1) / 2;
  for (let pixel = 0; pixel < DIAMOND_SIZE * DIAMOND_SIZE; pixel++) {
    const x = Math.abs((pixel % DIAMOND_SIZE) - middle);
    const y = Math.abs(Math.floor(pixel / DIAMOND_SIZE) - middle);
    const outside = (x + y) / Math.SQRT2 - DIAMOND_REACH;
    data[pixel * 4 + 3] = 255 * (FIELD_EDGE - outside / FIELD_PX);
  }
  return { width: DIAMOND_SIZE, height: DIAMOND_SIZE, data };
}

function measure(width: number, isDiamond: boolean): IconMeasures {
  const line = Math.min(LINE_WIDTH, width / 4);
  const inside = isDiamond ? width / 2 / Math.SQRT2 - line / 2 : width / 2 - line;
  return { inside, line, core: width / 4, disc: width / 2 };
}

/** One of an icon's measures, growing with the zoom as the flat map's icons do. */
function growing(part: keyof IconMeasures, scale = 1): NumberInPaint {
  return [
    "interpolate",
    ["linear"],
    ["zoom"],
    toMapLibreZoom(ICONS_GROW_FROM_ZOOM),
    ["*", scale, ["get", `${part}Far`]],
    toMapLibreZoom(ICONS_ARE_GROWN_FROM_ZOOM),
    ["*", scale, ["get", `${part}Near`]],
  ];
}

function iconProperties(airport: AirportMarker) {
  const { shape, near, far } = airportIcon(airport);
  const [close, distant] = [near, far].map((width) => measure(width, shape === AerodromeType.Business));
  return {
    id: airport.id,
    shape,
    insideNear: close.inside,
    insideFar: distant.inside,
    lineNear: close.line,
    lineFar: distant.line,
    coreNear: close.core,
    coreFar: distant.core,
    discNear: close.disc,
    discFar: distant.disc,
  };
}

/** The least significant first, so that a hub lies on top of whatever is beside it. */
function iconLayers(theme: BasemapTheme): LayerSpecification[] {
  const { paper, ink } = INKS[theme];
  const line: ColorInPaint = ["case", ["boolean", ["feature-state", "isHovered"], false], HOVERED, ink];
  const ring = (shape: AerodromeType): LayerSpecification => ({
    id: `${AIRPORT_ICONS}-${shape}`,
    type: "circle",
    source: AIRPORT_ICONS,
    filter: ["==", ["get", "shape"], shape],
    paint: {
      "circle-radius": growing("inside"),
      "circle-color": paper,
      "circle-stroke-color": line,
      "circle-stroke-width": growing("line"),
    },
  });

  return [
    {
      id: `${AIRPORT_ICONS}-${AerodromeType.Business}`,
      type: "symbol",
      source: AIRPORT_ICONS,
      filter: ["==", ["get", "shape"], AerodromeType.Business],
      layout: {
        "icon-image": DIAMOND_IMAGE,
        "icon-size": growing("inside", 1 / DIAMOND_REACH),
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
      },
      paint: {
        "icon-color": paper,
        "icon-halo-color": line,
        "icon-halo-width": growing("line"),
      },
    },
    ring(AerodromeType.Local),
    {
      id: `${AIRPORT_ICONS}-${AerodromeType.Commercial}`,
      type: "circle",
      source: AIRPORT_ICONS,
      filter: ["==", ["get", "shape"], AerodromeType.Commercial],
      paint: {
        "circle-radius": growing("disc"),
        "circle-color": line,
        "circle-stroke-color": paper,
        "circle-stroke-width": DISC_EDGE,
      },
    },
    ring(AerodromeType.InternationalHub),
    {
      id: `${AIRPORT_ICONS}-core`,
      type: "circle",
      source: AIRPORT_ICONS,
      filter: ["==", ["get", "shape"], AerodromeType.InternationalHub],
      paint: { "circle-radius": growing("core"), "circle-color": line },
    },
  ];
}

export function globeStyle(styles: BasemapStyles, theme: BasemapTheme, airports: AirportMarker[]): GlobeStyle {
  const icons = {
    ...pointSource(
      airports.map((airport) => ({
        position: [airport.location.latitude, airport.location.longitude],
        properties: iconProperties(airport),
      })),
    ),
    promoteId: "id",
  };
  return {
    ...composeGlobeStyle(styles[theme], { sources: { [AIRPORT_ICONS]: icons }, layers: iconLayers(theme) }),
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
