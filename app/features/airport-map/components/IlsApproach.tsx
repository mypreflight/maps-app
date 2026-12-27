import L from "leaflet";
import { useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { ILS_PANE } from "~/features/airport-map/components/chartPanes";
import { PrecisePolygon } from "~/features/airport-map/components/PrecisePolyline";
import { ilsFeather, morseCode } from "~/features/airport-map/model/calculation/ilsFeather.calculation";
import type { Navaid } from "~/features/airport-map/model/navaid.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { uprightRotation } from "~/features/runway/model/calculation/runwayMarkings.calculation";
import type { RunwayThreshold } from "~/features/runway/model/runwayMarkings.model";
import { escapeHtml } from "~/shared/lib/escapeHtml";

export type IlsStatus = "closed" | "in-use" | "unknown";

type Props = {
  threshold: RunwayThreshold;
  course: string;
  localizer: Navaid;
  status: IlsStatus;
};

const ONE_LABEL_FROM_PX = 170;
const BOTH_LABELS_FROM_PX = 420;
const LABEL_GAP_PX = 8;

export function IlsApproach({ threshold, course, localizer, status }: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const feather = useMemo(() => ilsFeather(threshold), [threshold]);
  const icon = useMemo(() => {
    const rotation = uprightRotation(feather.tip, feather.end);
    const turn = (rotation * Math.PI) / 180;
    const outward = (feather.labelBearing * Math.PI) / 180;
    const isAbove = Math.sin(outward) * Math.sin(turn) + Math.cos(outward) * Math.cos(turn) > 0;
    const lift = isAbove ? `calc(-50% - ${LABEL_GAP_PX}px)` : `calc(50% + ${LABEL_GAP_PX}px)`;
    const { code, frequency } = localizer;
    const lines = [`ILS | ${course}`, code && morseCode(code), [frequency, code].filter(Boolean).join(" ")].filter(
      (line): line is string => Boolean(line),
    );
    return L.divIcon({
      className: "map-marker",
      iconSize: [0, 0],
      iconAnchor: [0, 0],
      html: `<span class="chart-ils-label" style="transform: translate(-50%, -50%) rotate(${rotation.toFixed(1)}deg) translateY(${lift})">${lines.map((line) => `<span>${escapeHtml(line)}</span>`).join("")}</span>`,
    });
  }, [feather, course, localizer]);
  const length = map.project(feather.tip, zoom).distanceTo(map.project(feather.end, zoom));
  const labels =
    length >= BOTH_LABELS_FROM_PX ? feather.labels : length >= ONE_LABEL_FROM_PX ? feather.labels.slice(1) : [];

  return (
    <AirportPaneLayer pane={ILS_PANE}>
      <PrecisePolygon
        key={`open-${status}`}
        positions={feather.open}
        className={`chart-ils chart-ils--${status} chart-ils--open`}
        interactive={false}
        weight={2}
      />
      <PrecisePolygon
        key={`shaded-${status}`}
        positions={feather.shaded}
        className={`chart-ils chart-ils--${status}`}
        interactive={false}
        weight={2}
      />
      {labels.map((position) => (
        <Marker key={position.join()} position={position} icon={icon} interactive={false} keyboard={false} />
      ))}
    </AirportPaneLayer>
  );
}
