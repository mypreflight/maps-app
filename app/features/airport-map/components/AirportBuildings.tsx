import L from "leaflet";
import { useMemo } from "react";
import { Marker } from "react-leaflet";
import { AreaNames } from "~/features/airport-map/components/AreaNames";
import { BUILDING_NAMES_PANE, BUILDINGS_PANE } from "~/features/airport-map/components/chartPanes";
import { PrecisePolygon } from "~/features/airport-map/components/PrecisePolyline";
import type { AirportBuilding, ControlTower } from "~/features/airport-map/model/airportBuilding.model";
import { buildingNames } from "~/features/airport-map/model/calculation/airportNames.calculation";
import { AirportPaneLayer } from "~/features/flight/components/Map/Element/AirportPaneLayer";

type Props = {
  buildings: AirportBuilding[];
  towers: ControlTower[];
  showsTerminals: boolean;
};

const NAMES_FROM_ZOOM = 16;
const TOWER_ICON = L.divIcon({
  html: '<svg class="chart-control-tower" viewBox="0 0 18 24" aria-hidden="true"><path d="M2 3h14l-3 7H5zM7 10h4l1 13H6z"/></svg>',
  className: "map-marker",
  iconSize: [0, 0],
  iconAnchor: [0, 0],
});

export function AirportBuildings({ buildings, towers, showsTerminals }: Props) {
  const { main, terminals, other, names } = useMemo(
    () => ({
      main: buildings.filter(({ kind }) => kind !== "other" && kind !== "terminal").map(({ path }) => path),
      terminals: buildings.filter(({ kind }) => kind === "terminal").map(({ path }) => path),
      other: buildings.filter(({ kind }) => kind === "other").map(({ path }) => path),
      names: buildingNames(buildings),
    }),
    [buildings],
  );

  return (
    <>
      <AirportPaneLayer pane={BUILDINGS_PANE}>
        <PrecisePolygon
          positions={other}
          className="chart-building chart-building--other"
          interactive={false}
          weight={1}
        />
        <PrecisePolygon positions={main} className="chart-building" interactive={false} weight={1} />
        {showsTerminals && terminals.length > 0 && (
          <PrecisePolygon positions={terminals} className="terminal-polygon" interactive={false} weight={1.25} />
        )}
      </AirportPaneLayer>
      <AirportPaneLayer pane={BUILDING_NAMES_PANE}>
        <AreaNames names={names} className="chart-building-name" fromZoom={NAMES_FROM_ZOOM} />
        {towers.map(({ id, position }) => (
          <Marker
            key={id}
            position={position}
            icon={TOWER_ICON}
            title="Control tower"
            interactive={false}
            keyboard={false}
          />
        ))}
      </AirportPaneLayer>
    </>
  );
}
