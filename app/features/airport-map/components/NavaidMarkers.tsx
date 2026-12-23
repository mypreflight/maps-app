import L from "leaflet";
import { useMemo, useState } from "react";
import { Marker, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { NAVAIDS_PANE } from "~/features/airport-map/components/chartPanes";
import type { Navaid } from "~/features/airport-map/model/navaid.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import type { NavaidType } from "~/features/ground-detail/model/groundDetail.model";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  navaids: Navaid[];
};

const ILS_FROM_ZOOM = 15;
const VOR_FROM_ZOOM = 14;
const LOCALIZER_WIDTH_M = 36;
const LOCALIZER_MIN_PX = 16;
const GLIDESLOPE_PX = 14;
const VOR_PX = 20;

const NAMES: Record<NavaidType, string> = {
  localizer: "Localizer",
  glideslope: "Glideslope",
  vor: "VOR",
  "vor-dme": "VOR/DME",
  vortac: "VORTAC",
};

const HEXAGON = '<path class="chart-navaid__body" d="M7 4.5h10l5 7.5-5 7.5H7L2 12z"/><circle cx="12" cy="12" r="1.6"/>';
const SHAPES: Record<NavaidType, string> = {
  localizer: '<path d="M1 12H23M2 8v8M6 8v8M10 8v8M14 8v8M18 8v8M22 8v8"/>',
  glideslope: '<path d="M12 23V2M6 4h12M6 9.500h12M6 15h12"/>',
  vor: HEXAGON,
  "vor-dme": `<path class="chart-navaid__body" d="M2 4.500h20v15H2z"/>${HEXAGON}`,
  vortac: `${HEXAGON}<path class="chart-navaid__block" d="M8 19.500h8v3H8zM3.200 8.200 6 4 3.600 2.400.800 6.600zM20.800 8.200 18 4l2.400-1.600 2.800 4.200z"/>`,
};

function isIls(kind: NavaidType): boolean {
  return kind === "localizer" || kind === "glideslope";
}

function navaidIcon({ kind, bearing }: Navaid, scale: number) {
  const size =
    kind === "localizer"
      ? Math.max(LOCALIZER_MIN_PX, LOCALIZER_WIDTH_M / scale)
      : kind === "glideslope"
        ? GLIDESLOPE_PX
        : VOR_PX;
  const turn = kind === "localizer" && bearing !== null ? ` style="transform:rotate(${bearing}deg)"` : "";
  return L.divIcon({
    html: `<svg class="chart-navaid" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"${turn}>${SHAPES[kind]}</svg>`,
    className: "map-marker",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function nameOf({ kind, runway }: Navaid): string {
  return runway === null ? NAMES[kind] : `${NAMES[kind]} ${runway}`;
}

function signalOf({ code, frequency }: Navaid): string {
  return [code, frequency && `${frequency} MHz`].filter(Boolean).join(" · ");
}

export function NavaidMarkers({ navaids }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const shown = useMemo(
    () =>
      navaids
        .filter(({ kind }) => zoom >= (isIls(kind) ? ILS_FROM_ZOOM : VOR_FROM_ZOOM))
        .map((navaid) => ({
          id: navaid.id,
          position: navaid.position,
          name: nameOf(navaid),
          signal: signalOf(navaid),
          icon: navaidIcon(navaid, metersPerPixel(navaid.position[0], zoom)),
        })),
    [navaids, zoom],
  );

  return (
    <AirportPaneLayer pane={NAVAIDS_PANE}>
      {shown.map(({ id, position, name, signal, icon }) => (
        <Marker key={id} position={position} icon={icon} alt={[name, signal].filter(Boolean).join(", ")}>
          <Tooltip pane="tooltipPane" direction="top" offset={[0, -8]} className="chart-navaid-tooltip">
            <span className="chart-navaid-tooltip__name">{name}</span>
            {signal !== "" && <span className="chart-navaid-tooltip__signal">{signal}</span>}
          </Tooltip>
        </Marker>
      ))}
    </AirportPaneLayer>
  );
}
