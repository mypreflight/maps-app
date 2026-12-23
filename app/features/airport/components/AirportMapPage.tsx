import { useCallback, useEffect, useMemo, useState } from "react";
import { MapContainer } from "react-leaflet";
import { useNavigate } from "react-router";
import { SITE_TITLE } from "~/consts";
import { AirportLayer } from "~/features/airport/components/Map/AirportLayer";
import { AirportMarkers } from "~/features/airport/components/Map/AirportMarkers";
import { MapActions } from "~/features/airport/components/Map/MapActions";
import { MapCamera } from "~/features/airport/components/Map/MapCamera";
import { MapCredits } from "~/features/airport/components/Map/MapCredits";
import { ZoomControl } from "~/features/airport/components/Map/ZoomControl";
import { AirportDetails } from "~/features/airport/components/Panel/AirportDetails";
import { AirportDetailsBody } from "~/features/airport/components/Panel/AirportDetailsBody";
import { AirportListBody } from "~/features/airport/components/Panel/AirportListBody";
import { AirportPanel } from "~/features/airport/components/Panel/AirportPanel";
import { PanelHeader } from "~/features/airport/components/Panel/PanelHeader";
import { useAirportDrawing } from "~/features/airport/hooks/useAirportDrawing";
import { useAirportMarkers } from "~/features/airport/hooks/useAirportMarkers";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { airportBounds } from "~/features/airport/model/calculation/airportBounds.calculation";
import {
  bestMatch,
  findByCode,
  groupByQuality,
  searchAirports,
} from "~/features/airport/model/calculation/airportSearch.calculation";
import { countLayers } from "~/features/airport/model/calculation/layerCounts.calculation";
import { DEFAULT_LAYERS, type MapLayer } from "~/features/airport/model/mapLayer.model";
import { countAirports } from "~/features/airport/model/mapper/airportText.mapper";
import { ChartMovement } from "~/features/airport-map/components/ChartMovement";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";
import { MapWorldConstraint } from "~/features/flight/components/Map/Element/MapWorldConstraint";
import { SHELL_BARS_QUERY, useMediaQuery } from "~/shared/hooks/useMediaQuery";
import { usePageTitle } from "~/shared/hooks/usePageTitle";

type Props = {
  code: string | null;
};

const NO_AIRPORTS: AirportMarker[] = [];
const START_CENTER: [number, number] = [50, 10];
const START_ZOOM = 4;
const WITHOUT_TAXIWAYS = "Taxiways aren’t in yet. The map shows runways, terminals and stands.";

export function AirportMapPage({ code }: Props) {
  const navigate = useNavigate();
  const isWide = useMediaQuery(SHELL_BARS_QUERY);
  const { airports, hasFailed: haveAirportsFailed, retry: retryAirports } = useAirportMarkers();
  const [query, setQuery] = useState("");
  const [isEnterWaiting, setIsEnterWaiting] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [layers, setLayers] = useState<MapLayer[]>(DEFAULT_LAYERS);
  const [inView, setInView] = useState<AirportMarker[]>(NO_AIRPORTS);

  const known = airports ?? NO_AIRPORTS;
  const open = useMemo(() => (code === null ? null : findByCode(known, code)), [known, code]);
  const { place, drawing, hasFailed, retry } = useAirportDrawing(open?.id ?? null);
  const bounds = useMemo(() => (place ? airportBounds(place.airport, place.records) : null), [place]);

  const isSearching = query.trim() !== "";
  const listed = isSearching ? searchAirports(known, query) : inView;
  const others = useMemo(() => known.filter(({ id }) => id !== open?.id), [known, open]);
  const showsList = open === null || isSearching;
  const flagshipCount = groupByQuality(listed).flagship.length;

  usePageTitle(open === null ? SITE_TITLE : `${open.icaoCode} ${open.name}`, open === null ? "" : undefined);

  useEffect(() => {
    if (airports === null || code === null) return;
    if (open === null) {
      setQuery(code);
      setIsExpanded(true);
      navigate("/", { replace: true });
    } else if (open.icaoCode !== code) {
      navigate(`/${open.icaoCode}`, { replace: true });
    }
  }, [airports, code, open, navigate]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: opening an airport ends the search that found it
  useEffect(() => {
    if (open === null) return;
    setQuery("");
    setIsExpanded(false);
  }, [open?.id]);

  const openAirport = useCallback(({ icaoCode }: AirportMarker) => navigate(`/${icaoCode}`), [navigate]);

  const openBestMatch = useCallback(() => {
    if (airports === null) {
      setIsEnterWaiting(true);
      return;
    }
    const match = query.trim() === "" ? null : bestMatch(searchAirports(airports, query), query);
    if (match === null) return;
    setQuery("");
    openAirport(match);
  }, [airports, query, openAirport]);

  useEffect(() => {
    if (airports === null || !isEnterWaiting) return;
    setIsEnterWaiting(false);
    openBestMatch();
  }, [airports, isEnterWaiting, openBestMatch]);

  const changeQuery = (next: string) => {
    setQuery(next);
    setIsEnterWaiting(false);
  };

  const status =
    airports !== null && showsList && listed.length > 0 ? (
      <>
        <b className="font-semibold text-gray-900 dark:text-white">{countAirports(listed.length)}</b>
        {isSearching ? " found, " : " in view, "}
        {flagshipCount} flagship
      </>
    ) : null;

  const header = (
    <PanelHeader
      query={query}
      onQueryChange={changeQuery}
      onQuerySubmit={openBestMatch}
      isExpanded={isExpanded}
      onExpandedChange={setIsExpanded}
      status={status}
    />
  );

  return (
    <main className="airport-chart relative h-dvh w-full overflow-hidden bg-gray-100 dark:bg-gray-950">
      <MapContainer
        center={START_CENTER}
        zoom={START_ZOOM}
        zoomSnap={0}
        zoomControl={false}
        attributionControl={false}
        className="z-0 h-full w-full"
      >
        <MapTileLayer />
        <MapWorldConstraint />
        <ChartMovement />
        <MapCamera
          airports={known}
          isWide={isWide}
          bounds={bounds}
          isAirportOpen={code !== null}
          onAirportsInView={setInView}
        />
        <AirportMarkers airports={others} onOpen={openAirport} />
        {drawing && bounds && (
          <AirportLayer key={drawing.airport.id} drawing={drawing} bounds={bounds} layers={layers} />
        )}
        <ZoomControl />
      </MapContainer>
      <MapActions />
      <MapCredits />
      <AirportPanel fillsHeight={showsList}>
        {open === null ? header : <div className="hidden md:block">{header}</div>}
        {showsList ? (
          <div
            className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3 ${isExpanded ? "" : "hidden md:block"}`}
          >
            <AirportListBody
              airports={airports === null ? null : listed}
              query={query}
              hasFailed={haveAirportsFailed}
              onRetry={retryAirports}
            />
          </div>
        ) : (
          <AirportDetails
            airport={open}
            notice={drawing !== null && drawing.chart.taxiways.length === 0 ? WITHOUT_TAXIWAYS : null}
          >
            <AirportDetailsBody
              counts={drawing === null ? null : countLayers(drawing.records)}
              hasFailed={hasFailed}
              layers={layers}
              onLayersChange={setLayers}
              onRetry={retry}
            />
          </AirportDetails>
        )}
      </AirportPanel>
    </main>
  );
}
