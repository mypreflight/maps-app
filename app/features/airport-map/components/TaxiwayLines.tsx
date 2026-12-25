import L from "leaflet";
import { useDeferredValue, useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import { TAXIWAY_NAMES_PANE, TAXIWAY_PAINT_PANE, TAXIWAYS_PANE } from "~/features/airport-map/components/chartPanes";
import { CENTERLINES_ZOOM_THRESHOLD } from "~/features/airport-map/components/chartZooms";
import { PrecisePolygon, PrecisePolyline } from "~/features/airport-map/components/PrecisePolyline";
import { useViewBounds } from "~/features/airport-map/hooks/useViewBounds";
import {
  labelsWithRoom,
  placeTaxiwayLabels,
  type ReservedName,
  type TaxiwayLabel,
} from "~/features/airport-map/model/calculation/taxiwayLabels.calculation";
import {
  type PlateText,
  plateText,
  withWingspanLimits,
} from "~/features/airport-map/model/calculation/taxiwayMarks.calculation";
import { TAXIWAY_WIDTH_M } from "~/features/airport-map/model/calculation/taxiwayPavement.calculation";
import type {
  HoldingPoint,
  Pavement,
  RunwayStrip,
  Taxiway,
  TaxiwayColor,
} from "~/features/airport-map/model/taxiway.model";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { escapeHtml } from "~/shared/lib/escapeHtml";
import { metersPerPixel } from "~/shared/lib/mapScale";

type Props = {
  taxiways: Taxiway[];
  pavement: Pavement[];
  holdingPoints: HoldingPoint[];
  runways: RunwayStrip[];
  reserved: ReservedName[];
  selectedRef: string | null;
  onSelect: (ref: string) => void;
};

const MIN_WIDTH_PX = 1.5;
const NAMES_ZOOM_THRESHOLD = 14;
const EVERY_NAME_ZOOM_THRESHOLD = 15;
const CENTERLINE_WIDTH_M = 0.9;
const MAJOR_TAXIWAY_M = 400;
const STOP_NAME_ZOOM_THRESHOLD = 16;
const LIMITS_ZOOM_THRESHOLD = 16;

const NO_PLATES: TaxiwayLabel[] = [];

const LINE_COLORS: TaxiwayColor[] = ["yellow", "green", "red", "orange", "blue"];

function plateIcon({ ref, limit }: PlateText, color: TaxiwayColor, active: boolean) {
  const plateClass = `chart-taxiway-plate chart-taxiway-plate--${color}${active ? " chart-taxiway-plate--active" : ""}`;
  return new L.DivIcon({
    html: `<div class="map-runway-anchor"><span class="${plateClass}">${escapeHtml(ref)}${limit === null ? "" : `<small>\u2194 ${escapeHtml(limit)}</small>`}</span></div>`,
    className: "map-marker",
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export function TaxiwayLines({ taxiways, pavement, holdingPoints, runways, reserved, selectedRef, onSelect }: Props) {
  const map = useMap();
  const view = useViewBounds();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  const centerlines = useMemo(
    () =>
      LINE_COLORS.map((color) => ({
        color,
        paths: taxiways.filter((taxiway) => taxiway.color === color).map(({ path }) => path),
      })).filter(({ paths }) => paths.length > 0),
    [taxiways],
  );
  const selected = useMemo(
    () => taxiways.filter(({ ref }) => ref !== null && ref === selectedRef).map(({ path }) => path),
    [taxiways, selectedRef],
  );
  const scale = metersPerPixel(taxiways[0].path[0][0], zoom);
  const namesZoom = useDeferredValue(zoom);
  const namesScale = metersPerPixel(taxiways[0].path[0][0], namesZoom);
  const hasLimits = namesZoom >= LIMITS_ZOOM_THRESHOLD;
  const lettered = useMemo(() => (hasLimits ? withWingspanLimits(taxiways) : taxiways), [hasLimits, taxiways]);
  const hasPlates = namesZoom >= NAMES_ZOOM_THRESHOLD || selectedRef !== null;
  const plates = useMemo(
    () =>
      hasPlates
        ? placeTaxiwayLabels(
            lettered,
            holdingPoints,
            runways,
            namesZoom,
            namesScale,
            namesZoom >= STOP_NAME_ZOOM_THRESHOLD,
            reserved,
          )
        : NO_PLATES,
    [hasPlates, lettered, holdingPoints, runways, reserved, namesScale, namesZoom],
  );
  const roomyPlates = useMemo(
    () =>
      labelsWithRoom(
        plates.filter(
          ({ length }) =>
            namesZoom >= EVERY_NAME_ZOOM_THRESHOLD || (namesZoom >= NAMES_ZOOM_THRESHOLD && length >= MAJOR_TAXIWAY_M),
        ),
        namesScale,
      ),
    [plates, namesScale, namesZoom],
  );
  const drawnPlates = useMemo(() => {
    const roomy = new Set(roomyPlates);
    const colorOf = (ref: string) => taxiways.find((taxiway) => taxiway.ref === ref)?.color ?? "yellow";
    return plates
      .map((plate) => ({ ...plate, text: plateText(plate.ref), isRoomy: roomy.has(plate) }))
      .filter(({ text, isRoomy }) => text.ref === selectedRef || isRoomy)
      .map(({ key, position, text }) => ({
        key,
        position,
        ref: text.ref,
        icon: plateIcon(text, colorOf(text.ref), text.ref === selectedRef),
      }));
  }, [plates, roomyPlates, taxiways, selectedRef]);
  const shownPlates = drawnPlates.filter(({ position }) => view.contains(position));
  const width = Math.max(MIN_WIDTH_PX, TAXIWAY_WIDTH_M / scale);

  return (
    <>
      <AirportPaneLayer pane={TAXIWAYS_PANE}>
        {pavement.map(({ id, rings }) => (
          <PrecisePolygon key={id} positions={rings} className="chart-pavement" interactive={false} weight={1} />
        ))}
        <PrecisePolyline
          positions={selected}
          className="chart-taxiway--active"
          fill={false}
          interactive={false}
          pathOptions={{ weight: width }}
        />
      </AirportPaneLayer>
      <AirportPaneLayer pane={TAXIWAY_PAINT_PANE}>
        {zoom >= CENTERLINES_ZOOM_THRESHOLD &&
          centerlines.map(({ color, paths }) => (
            <PrecisePolyline
              key={color}
              positions={paths}
              className={`chart-centerline chart-centerline--${color}`}
              fill={false}
              interactive={false}
              pathOptions={{ weight: Math.max(color === "yellow" ? 1 : 1.5, CENTERLINE_WIDTH_M / scale) }}
            />
          ))}
      </AirportPaneLayer>
      <AirportPaneLayer pane={TAXIWAY_NAMES_PANE}>
        {shownPlates.map(({ key, ref, position, icon }) => (
          <Marker
            key={key}
            position={position}
            icon={icon}
            alt={`Taxiway ${ref}`}
            eventHandlers={{ click: () => onSelect(ref) }}
          />
        ))}
      </AirportPaneLayer>
    </>
  );
}
