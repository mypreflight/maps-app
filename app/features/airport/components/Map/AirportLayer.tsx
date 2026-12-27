import type L from "leaflet";
import { useState } from "react";
import { Popup } from "react-leaflet";
import { ClosurePopupCard } from "~/features/airport/components/Briefing/ClosurePopupCard";
import { StandPopupCard } from "~/features/airport/components/Briefing/StandPopupCard";
import { TrafficArrows } from "~/features/airport/components/Map/TrafficArrows";
import type { AirportDrawing } from "~/features/airport/hooks/useAirportDrawing";
import { usePickedGround } from "~/features/airport/hooks/usePickedGround";
import type { RunwaysInUse } from "~/features/airport/model/atis.model";
import { closuresOf } from "~/features/airport/model/calculation/groundClosures.calculation";
import { ClosureFacility, type ClosureSource, type ReportedClosure } from "~/features/airport/model/closure.model";
import type { GroundReport } from "~/features/airport/model/groundReport.model";
import type { MapLayer } from "~/features/airport/model/mapLayer.model";
import { AirportChart } from "~/features/airport-map/components/AirportChart";
import { ChartRunways } from "~/features/airport-map/components/ChartRunways";
import { ChartSheets } from "~/features/airport-map/components/ChartSheets";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import { AirportShapePolygon } from "~/features/flight/components/Map/Element/AirportShapePolygon";
import { RUNWAYS_PANE, TERMINALS_PANE } from "~/features/flight/components/Map/Element/airportPanes";
import { RunwayStatusLayer } from "~/features/flight/components/Map/Element/RunwayStatusLayer";
import { TerminalPolygons } from "~/features/flight/components/Map/Element/TerminalPolygons";

type Props = {
  drawing: AirportDrawing;
  bounds: L.LatLngBounds;
  layers: MapLayer[];
  /** Null for a visitor, who sees the airport without what is closed or in use. */
  report?: GroundReport | null;
  /** Opens the ATIS or the NOTAM that closes something. */
  onOpenSource?: (source: ClosureSource) => void;
};

const NO_IDS: string[] = [];
const NO_RUNWAYS_IN_USE: RunwaysInUse = { arrival: [], departure: [] };
const NO_CLOSURES: ReportedClosure[] = [];
const POPUP_WIDTH = 232;
const CLOSURE_POPUP_WIDTH = 300;
const POPUP_PADDING: L.PointTuple = [16, 16];

export function AirportLayer({
  drawing: { airport, records, chart },
  bounds,
  layers,
  report = null,
  onOpenSource,
}: Props) {
  const [standId, setStandId] = useState<string | null>(null);
  const { runways, terminals } = records;
  const stand = chart.stands.find(({ id }) => id === standId) ?? null;
  const closures = report?.closures ?? NO_CLOSURES;
  const closedRunwayIds = report?.closed.runwayIds ?? NO_IDS;
  const runwaysInUse = report?.runwaysInUse ?? NO_RUNWAYS_IN_USE;
  const { picked, runwayId, taxiway, pickRunway, pickTaxiway, drop } = usePickedGround(closures);
  const pickedClosures = picked === null ? NO_CLOSURES : closuresOf(closures, picked.kind, picked.name);
  const standClosures = stand === null ? NO_CLOSURES : closuresOf(closures, ClosureFacility.Stand, stand.name);
  const standWidth = standClosures.length > 0 ? CLOSURE_POPUP_WIDTH : POPUP_WIDTH;
  const shows = (layer: MapLayer) => layers.includes(layer);

  return (
    <ChartSheets>
      <AirportShapePolygon airport={airport} />
      <AirportChart
        airport={airport}
        map={chart}
        runways={runways}
        bounds={bounds}
        arrivalsInUse={runwaysInUse.arrival}
        arrivalRunwayId={null}
        ownStandId={null}
        showsRunways={shows("runways")}
        showsTerminals={shows("terminals")}
        showsStands={shows("stands")}
        showsGates={shows("gates")}
        onSelectStand={setStandId}
        closed={report?.closed}
        selectedTaxiway={taxiway}
        onSelectTaxiway={pickTaxiway}
      />
      <AirportPaneLayer pane={TERMINALS_PANE}>
        {shows("terminals") && <TerminalPolygons terminals={terminals} />}
      </AirportPaneLayer>
      <AirportPaneLayer pane={RUNWAYS_PANE}>
        {shows("runways") && (
          <ChartRunways
            runways={runways}
            closedRunwayIds={closedRunwayIds}
            confirmedRunwayIds={NO_IDS}
            flightRunwayIds={NO_IDS}
            inUseRunwayIds={[...runwaysInUse.arrival, ...runwaysInUse.departure]}
            selectedRunwayId={runwayId}
            onSelectClosed={pickRunway}
          />
        )}
      </AirportPaneLayer>
      {shows("runways") && (
        <TrafficArrows runways={runways} runwaysInUse={runwaysInUse} closedRunwayIds={closedRunwayIds} />
      )}
      {shows("runways") && (
        <RunwayStatusLayer
          runways={runways}
          runwaysInUse={runwaysInUse}
          closedRunwayIds={closedRunwayIds}
          atis={report === null ? "not-read" : report.hasAtis ? "reported" : "missing"}
          paintsNumbers
        />
      )}
      {picked !== null && pickedClosures.length > 0 && (
        <Popup
          key={picked.pickedAt}
          position={picked.position}
          className="map-stand-popup"
          closeButton={false}
          offset={[0, -6]}
          minWidth={CLOSURE_POPUP_WIDTH}
          maxWidth={CLOSURE_POPUP_WIDTH}
          autoPanPadding={POPUP_PADDING}
          eventHandlers={{ remove: () => drop(picked) }}
        >
          <ClosurePopupCard
            kind={picked.kind === ClosureFacility.Runway ? "Runway" : "Taxiway"}
            name={picked.name}
            closures={pickedClosures}
            onOpenSource={onOpenSource}
            onClose={() => drop(picked)}
          />
        </Popup>
      )}
      {shows("stands") && stand?.coordinates && (
        <Popup
          key={stand.id}
          position={[stand.coordinates.latitude, stand.coordinates.longitude]}
          className="map-stand-popup"
          closeButton={false}
          offset={[0, -6]}
          minWidth={standWidth}
          maxWidth={standWidth}
          autoPanPadding={POPUP_PADDING}
          eventHandlers={{ remove: () => setStandId((open) => (open === stand.id ? null : open)) }}
        >
          <StandPopupCard
            parkingPosition={stand}
            closures={standClosures}
            onOpenSource={onOpenSource}
            terminal={terminals.find(({ id }) => id === stand.terminalId) ?? null}
            onClose={() => setStandId(null)}
          />
        </Popup>
      )}
    </ChartSheets>
  );
}
