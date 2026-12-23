import type L from "leaflet";
import { useMemo, useState } from "react";
import type { Airport } from "~/features/airport/model/airport.model";
import { AirportBuildings } from "~/features/airport-map/components/AirportBuildings";
import { AirportFarLabel } from "~/features/airport-map/components/AirportFarLabel";
import { AirportGround } from "~/features/airport-map/components/AirportGround";
import { AirportZoomStages } from "~/features/airport-map/components/AirportZoomStages";
import { ApproachLights } from "~/features/airport-map/components/ApproachLights";
import { AreaNames } from "~/features/airport-map/components/AreaNames";
import { ConstructionSites } from "~/features/airport-map/components/ConstructionSites";
import { APRON_NAMES_PANE, STAND_NAMES_PANE } from "~/features/airport-map/components/chartPanes";
import { DeicingPads } from "~/features/airport-map/components/DeicingPads";
import { DisusedTaxiways } from "~/features/airport-map/components/DisusedTaxiways";
import { GateNames } from "~/features/airport-map/components/GateNames";
import { HoldingPointLines } from "~/features/airport-map/components/HoldingPointLines";
import { IlsApproach } from "~/features/airport-map/components/IlsApproach";
import { JetBridges } from "~/features/airport-map/components/JetBridges";
import { NavaidMarkers } from "~/features/airport-map/components/NavaidMarkers";
import { OnewayArrows } from "~/features/airport-map/components/OnewayArrows";
import { PapiLights } from "~/features/airport-map/components/PapiLights";
import { StandLines } from "~/features/airport-map/components/StandLines";
import { StandNames } from "~/features/airport-map/components/StandNames";
import { Stopways } from "~/features/airport-map/components/Stopways";
import { TaxiwayLines } from "~/features/airport-map/components/TaxiwayLines";
import { TerminalNames } from "~/features/airport-map/components/TerminalNames";
import { WindsockMarkers } from "~/features/airport-map/components/WindsockMarkers";
import type { AirportMap } from "~/features/airport-map/model/airportMap.model";
import { arrivalIls, pointsSouth } from "~/features/airport-map/model/calculation/arrivalIls.calculation";
import type { StandName } from "~/features/airport-map/model/calculation/standNames.calculation";
import type { TerminalName } from "~/features/airport-map/model/calculation/terminalNames.calculation";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";
import type { Runway } from "~/features/runway";

type Props = {
  airport: Airport;
  map: AirportMap;
  runways: Runway[];
  bounds: L.LatLngBounds;
  arrivalRunwayId: string | null;
  ownStandId: string | null;
  showsRunways: boolean;
  showsTerminals: boolean;
  showsStands: boolean;
  showsGates: boolean;
  onSelectStand: (standId: string) => void;
  namesFromZoom?: number;
};

const NO_STANDS: StandName[] = [];
const NO_TERMINALS: TerminalName[] = [];
const APRON_NAMES_FROM_ZOOM = 16;

export function AirportChart({
  airport,
  map,
  runways,
  bounds,
  arrivalRunwayId,
  ownStandId,
  showsRunways,
  showsTerminals,
  showsStands,
  showsGates,
  onSelectStand,
  namesFromZoom,
}: Props) {
  const [selectedTaxiway, setSelectedTaxiway] = useState<string | null>(null);
  const outline = useMemo(
    () => (airport.shape ?? []).map(({ latitude, longitude }): [number, number] => [latitude, longitude]),
    [airport.shape],
  );
  const ils = useMemo(() => arrivalIls(arrivalRunwayId, runways, map.navaids), [arrivalRunwayId, runways, map]);
  const oneWay = useMemo(() => map.taxiways.filter((taxiway) => taxiway.oneWay), [map]);
  const standNames = useMemo(() => map.standNames.filter(({ id }) => id !== ownStandId), [map, ownStandId]);
  const apronPlaces = useMemo(
    () =>
      map.apronNames.map(({ key, ref, position, clearance }) => ({
        id: key,
        name: ref,
        position,
        alternatives: [],
        clearance,
      })),
    [map],
  );
  const reserved = useMemo(
    () => [
      ...map.deicingPads.map(({ name, center }) => ({ name, position: center })),
      ...map.terminalNames.map(({ name, positions }) => ({ name, position: positions[0] })),
    ],
    [map],
  );
  const stands = showsStands ? standNames : NO_STANDS;
  const gates = showsGates ? map.gateNames : NO_STANDS;
  const terminals = showsTerminals ? map.terminalNames : NO_TERMINALS;

  return (
    <>
      <AirportZoomStages bounds={bounds} />
      <AirportGround outline={outline} pavement={map.pavement} runways={runways} aprons={map.aprons} />
      <ConstructionSites sites={map.construction} />
      <DisusedTaxiways paths={map.disusedPaths} />
      {showsRunways && <Stopways stopways={map.stopways} />}
      {map.taxiways.length > 0 && (
        <TaxiwayLines
          taxiways={map.taxiways}
          pavement={map.pavement}
          holdingPoints={map.holdingPoints}
          runways={map.runwayStrips}
          reserved={reserved}
          selectedRef={selectedTaxiway}
          onSelect={(ref) => setSelectedTaxiway((current) => (current === ref ? null : ref))}
        />
      )}
      <DeicingPads pads={map.deicingPads} />
      <AirportBuildings buildings={map.buildings} towers={map.controlTowers} showsTerminals={showsTerminals} />
      {showsStands && <StandLines lines={map.standLines} />}
      {showsTerminals && <JetBridges bridges={map.jetBridges} />}
      <AirportPaneLayer pane={APRON_NAMES_PANE}>
        <AreaNames names={map.apronNames} className="chart-apron-name" fromZoom={APRON_NAMES_FROM_ZOOM} />
      </AirportPaneLayer>
      <AirportPaneLayer pane={STAND_NAMES_PANE}>
        <StandNames
          names={stands}
          gates={gates}
          aprons={apronPlaces}
          terminals={terminals}
          onSelect={onSelectStand}
          fromZoom={namesFromZoom}
        />
        <GateNames names={gates} fromZoom={namesFromZoom} />
      </AirportPaneLayer>
      <TerminalNames names={terminals} gates={gates} stands={stands} />
      {showsRunways && ils !== null && (
        <IlsApproach threshold={ils.threshold} course={ils.course} localizer={ils.localizer} />
      )}
      <OnewayArrows taxiways={oneWay} holdingPoints={map.holdingPoints} runways={map.runwayStrips} />
      <NavaidMarkers navaids={map.navaids} />
      {showsRunways && <ApproachLights lights={map.approachLights} />}
      {showsRunways && <PapiLights papis={map.papis} />}
      <WindsockMarkers windsocks={map.windsocks} />
      <AirportFarLabel airport={airport} isAbove={ils !== null && pointsSouth(ils.threshold)} />
      <HoldingPointLines holdingPoints={map.holdingPoints} />
    </>
  );
}
