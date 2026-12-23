import type L from "leaflet";
import { useState } from "react";
import { Popup } from "react-leaflet";
import { StandPopupCard } from "~/features/airport/components/Briefing/StandPopupCard";
import type { AirportDrawing } from "~/features/airport/hooks/useAirportDrawing";
import type { RunwaysInUse } from "~/features/airport/model/atis.model";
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
};

const NO_IDS: string[] = [];
const NO_RUNWAYS_IN_USE: RunwaysInUse = { arrival: [], departure: [] };
const POPUP_WIDTH = 232;
const POPUP_PADDING: L.PointTuple = [16, 16];

export function AirportLayer({ drawing: { airport, records, chart }, bounds, layers }: Props) {
  const [standId, setStandId] = useState<string | null>(null);
  const { runways, terminals } = records;
  const stand = chart.stands.find(({ id }) => id === standId) ?? null;
  const shows = (layer: MapLayer) => layers.includes(layer);

  return (
    <ChartSheets>
      <AirportShapePolygon airport={airport} />
      <AirportChart
        airport={airport}
        map={chart}
        runways={runways}
        bounds={bounds}
        arrivalRunwayId={null}
        ownStandId={null}
        showsRunways={shows("runways")}
        showsTerminals={shows("terminals")}
        showsStands={shows("stands")}
        showsGates={shows("gates")}
        onSelectStand={setStandId}
      />
      <AirportPaneLayer pane={TERMINALS_PANE}>
        {shows("terminals") && <TerminalPolygons terminals={terminals} />}
      </AirportPaneLayer>
      <AirportPaneLayer pane={RUNWAYS_PANE}>
        {shows("runways") && (
          <ChartRunways
            runways={runways}
            closedRunwayIds={NO_IDS}
            confirmedRunwayIds={NO_IDS}
            flightRunwayIds={NO_IDS}
            inUseRunwayIds={NO_IDS}
          />
        )}
      </AirportPaneLayer>
      {shows("runways") && (
        <RunwayStatusLayer
          runways={runways}
          runwaysInUse={NO_RUNWAYS_IN_USE}
          closedRunwayIds={NO_IDS}
          atis="not-read"
          paintsNumbers
        />
      )}
      {shows("stands") && stand?.coordinates && (
        <Popup
          key={stand.id}
          position={[stand.coordinates.latitude, stand.coordinates.longitude]}
          className="map-stand-popup"
          closeButton={false}
          offset={[0, -6]}
          minWidth={POPUP_WIDTH}
          maxWidth={POPUP_WIDTH}
          autoPanPadding={POPUP_PADDING}
          eventHandlers={{ remove: () => setStandId((open) => (open === stand.id ? null : open)) }}
        >
          <StandPopupCard
            parkingPosition={stand}
            terminal={terminals.find(({ id }) => id === stand.terminalId) ?? null}
            onClose={() => setStandId(null)}
          />
        </Popup>
      )}
    </ChartSheets>
  );
}
