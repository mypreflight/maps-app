import L, { type LatLngTuple } from "leaflet";
import { useDeferredValue, useMemo, useState } from "react";
import { Marker, useMap, useMapEvents } from "react-leaflet";
import {
  CLOSED_TAXIWAYS_PANE,
  TAXIWAY_NAMES_PANE,
  TAXIWAY_PAINT_PANE,
  TAXIWAYS_PANE,
} from "~/features/airport-map/components/chartPanes";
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
import { closedPavement, TAXIWAY_WIDTH_M } from "~/features/airport-map/model/calculation/taxiwayPavement.calculation";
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
  closedTaxiways: Taxiway[];
  openTaxiways: Taxiway[];
  /** Whether the closed pavement itself takes a click, not only its letter. */
  opensClosed: boolean;
  onSelect: (ref: string, position: LatLngTuple) => void;
};

const MIN_WIDTH_PX = 1.5;
const NAMES_ZOOM_THRESHOLD = 14;
const EVERY_NAME_ZOOM_THRESHOLD = 15;
const CENTERLINE_WIDTH_M = 0.9;
const MAJOR_TAXIWAY_M = 400;
const STOP_NAME_ZOOM_THRESHOLD = 16;
const LIMITS_ZOOM_THRESHOLD = 16;
const EASY_TO_HIT_PX = 14;
const OUTLINE_PX = 3;
const NO_PAVEMENT: Pavement[] = [];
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

export function TaxiwayLines({
  taxiways,
  pavement,
  holdingPoints,
  runways,
  reserved,
  selectedRef,
  closedTaxiways,
  openTaxiways,
  opensClosed,
  onSelect,
}: Props) {
  const map = useMap();
  const view = useViewBounds();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  const closed = useMemo(
    () => (openTaxiways.length === 0 ? pavement : closedPavement(closedTaxiways, openTaxiways, runways)),
    [closedTaxiways, openTaxiways, pavement, runways],
  );
  const centerlines = useMemo(
    () =>
      LINE_COLORS.map((color) => ({
        color,
        paths: taxiways.filter((taxiway) => taxiway.color === color).map(({ path }) => path),
      })).filter(({ paths }) => paths.length > 0),
    [taxiways],
  );
  const closedNames = useMemo(
    () => [...new Set(closedTaxiways.flatMap(({ ref }) => (ref === null ? [] : [ref])))],
    [closedTaxiways],
  );
  const isClosedSelected = selectedRef !== null && closedNames.includes(selectedRef);
  const selected = useMemo(
    () =>
      isClosedSelected ? [] : taxiways.filter(({ ref }) => ref !== null && ref === selectedRef).map(({ path }) => path),
    [taxiways, selectedRef, isClosedSelected],
  );
  const outlined = useMemo(
    () =>
      isClosedSelected
        ? closedPavement(
            closedTaxiways.filter(({ ref }) => ref === selectedRef),
            openTaxiways,
            runways,
          )
        : NO_PAVEMENT,
    [closedTaxiways, openTaxiways, runways, selectedRef, isClosedSelected],
  );
  const scale = metersPerPixel(taxiways[0].path[0][0], zoom);
  const namesZoom = useDeferredValue(zoom);
  const namesScale = metersPerPixel(taxiways[0].path[0][0], namesZoom);
  const hasLimits = namesZoom >= LIMITS_ZOOM_THRESHOLD;
  const lettered = useMemo(() => (hasLimits ? withWingspanLimits(taxiways) : taxiways), [hasLimits, taxiways]);
  const letteredClosed = useMemo(() => {
    if (openTaxiways.length === 0) return [];
    return hasLimits ? withWingspanLimits(closedTaxiways) : closedTaxiways;
  }, [hasLimits, closedTaxiways, openTaxiways]);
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
            letteredClosed,
          )
        : NO_PLATES,
    [hasPlates, lettered, holdingPoints, runways, reserved, letteredClosed, namesScale, namesZoom],
  );
  const roomyPlates = useMemo(
    () =>
      labelsWithRoom(
        plates.filter(
          ({ length, isOnClosed }) =>
            namesZoom >= EVERY_NAME_ZOOM_THRESHOLD ||
            (namesZoom >= NAMES_ZOOM_THRESHOLD && (isOnClosed || length >= MAJOR_TAXIWAY_M)),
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
        {outlined.map(({ id, rings }) => (
          <PrecisePolygon
            key={`${selectedRef}-${id}`}
            positions={rings}
            className="chart-closed-outline"
            fill={false}
            interactive={false}
            weight={OUTLINE_PX * 2}
          />
        ))}
      </AirportPaneLayer>
      <AirportPaneLayer pane={CLOSED_TAXIWAYS_PANE}>
        {closed.map(({ id, rings }) => (
          <PrecisePolygon
            key={`${id}-${rings.length}-${rings[0].length}`}
            positions={rings}
            className="chart-pavement chart-pavement--closed"
            interactive={false}
            weight={1}
          />
        ))}
        {(opensClosed ? closedNames : []).map((ref) => (
          <PrecisePolyline
            key={ref}
            positions={closedTaxiways.filter((taxiway) => taxiway.ref === ref).map(({ path }) => path)}
            className="chart-closed-hit"
            fill={false}
            pathOptions={{ weight: Math.max(EASY_TO_HIT_PX, width) }}
            eventHandlers={{ click: ({ latlng }) => onSelect(ref, [latlng.lat, latlng.lng]) }}
          />
        ))}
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
            eventHandlers={{ click: () => onSelect(ref, position) }}
          />
        ))}
      </AirportPaneLayer>
    </>
  );
}
