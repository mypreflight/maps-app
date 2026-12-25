import L from "leaflet";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapContainer } from "react-leaflet";
import { useLocation, useNavigate } from "react-router";
import { SITE_HEADING, SITE_HEADLINE } from "~/consts";
import { AirportLayer } from "~/features/airport/components/Map/AirportLayer";
import { AirportMarkers } from "~/features/airport/components/Map/AirportMarkers";
import { MapActions } from "~/features/airport/components/Map/MapActions";
import { MapCamera } from "~/features/airport/components/Map/MapCamera";
import { MapCredits } from "~/features/airport/components/Map/MapCredits";
import { SheetControls } from "~/features/airport/components/Map/SheetControls";
import { StatusBarShade } from "~/features/airport/components/Map/StatusBarShade";
import { ZoomControl } from "~/features/airport/components/Map/ZoomControl";
import { AirportDetails } from "~/features/airport/components/Panel/AirportDetails";
import { AirportDetailsBody } from "~/features/airport/components/Panel/AirportDetailsBody";
import { AirportListBody } from "~/features/airport/components/Panel/AirportListBody";
import { AirportPanel } from "~/features/airport/components/Panel/AirportPanel";
import { AirportSummary } from "~/features/airport/components/Panel/AirportSummary";
import { ListSummary } from "~/features/airport/components/Panel/ListSummary";
import { PanelHeader } from "~/features/airport/components/Panel/PanelHeader";
import { useAirportDrawing } from "~/features/airport/hooks/useAirportDrawing";
import { useAirportMarkers } from "~/features/airport/hooks/useAirportMarkers";
import { useMapTurnGestures } from "~/features/airport/hooks/useMapTurn";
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
import { airportTitle } from "~/features/airport/model/mapper/airportHead.mapper";
import { countAirports } from "~/features/airport/model/mapper/airportText.mapper";
import { AirportZoomStages } from "~/features/airport-map/components/AirportZoomStages";
import { ChartMovement } from "~/features/airport-map/components/ChartMovement";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";
import { MapWorldConstraint } from "~/features/flight/components/Map/Element/MapWorldConstraint";
import { SHELL_BARS_QUERY, useMediaQuery } from "~/shared/hooks/useMediaQuery";
import { usePageTitle } from "~/shared/hooks/usePageTitle";

type Props = {
  code: string | null;
};

const NO_AIRPORTS: AirportMarker[] = [];
/** With no airport drawn, the zoom stages only fade the names of the airports in. */
const NO_BOUNDS = L.latLngBounds([0, 0], [0, 0]);
const START_CENTER: [number, number] = [50, 10];
const START_ZOOM = 4;
const WITHOUT_TAXIWAYS = "Taxiways aren’t in yet. The map shows runways, terminals and stands.";

export function AirportMapPage({ code }: Props) {
  const navigate = useNavigate();
  const { key: visit } = useLocation();
  const isWide = useMediaQuery(SHELL_BARS_QUERY);
  const { airports, hasFailed: haveAirportsFailed, retry: retryAirports } = useAirportMarkers();
  const [query, setQuery] = useState("");
  const [isEnterWaiting, setIsEnterWaiting] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const isOpenedByMap = useRef(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  const [frame, setFrame] = useState<HTMLElement | null>(null);
  useMapTurnGestures(map, frame);
  const [layers, setLayers] = useState<MapLayer[]>(DEFAULT_LAYERS);
  const [inView, setInView] = useState<AirportMarker[]>(NO_AIRPORTS);

  const known = airports ?? NO_AIRPORTS;
  const open = useMemo(() => (code === null ? null : findByCode(known, code)), [known, code]);
  const { place, drawing, hasFailed, retry } = useAirportDrawing(open?.id ?? null);
  const bounds = useMemo(() => (place ? airportBounds(place.airport, place.records) : null), [place]);

  /** A phone's sheet still shows these while it goes down, after the airport has closed. */
  const [lastOpen, setLastOpen] = useState(open);
  const [lastDrawing, setLastDrawing] = useState(drawing);
  if (open !== null && open !== lastOpen) setLastOpen(open);
  if (drawing !== null && drawing !== lastDrawing) setLastDrawing(drawing);
  const inSheet = open === null ? lastDrawing : drawing;

  const isSearching = query.trim() !== "";
  const isSearchScreen = isSearchOpen && !isWide;
  /** The map reports what is in view only while no airport is open. */
  const unsearched = open === null ? inView : known;
  const listed = isSearching ? searchAirports(known, query) : unsearched;
  const showsList = open === null || isSearching || isSearchScreen;
  const flagshipCount = groupByQuality(listed).flagship.length;

  usePageTitle(open === null ? (code === null ? SITE_HEADLINE : null) : airportTitle(open));

  useEffect(() => {
    if (airports === null || code === null) return;
    if (open === null) {
      setQuery(code);
      setIsSearchOpen(true);
      navigate("/", { replace: true });
    } else if (open.icaoCode !== code) {
      navigate(`/${open.icaoCode}`, { replace: true });
    }
  }, [airports, code, open, navigate]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: going to an airport ends the search, even to the open one
  useEffect(() => {
    if (open === null) return;
    setQuery("");
    setIsSearchOpen(false);
    searchInput.current?.blur();
  }, [open?.id, visit]);

  /** The sheet unfolds for an airport someone picked. One the map came upon leaves the map its room. */
  // biome-ignore lint/correctness/useExhaustiveDependencies: a sheet folded by hand stays folded until the airport changes
  useEffect(() => {
    setIsExpanded(open !== null && !isOpenedByMap.current);
    isOpenedByMap.current = false;
  }, [open?.id]);

  const followMap = useCallback(
    (airport: AirportMarker | null) => {
      isOpenedByMap.current = airport !== null;
      navigate(airport === null ? "/" : `/${airport.icaoCode}`, { replace: true });
    },
    [navigate],
  );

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

  const clearSearch = () => {
    changeQuery("");
    searchInput.current?.focus();
  };

  const status =
    airports !== null && showsList && listed.length > 0 ? (
      <>
        <b className="font-bold text-gray-900 dark:text-white">{countAirports(listed.length)}</b>
        {isSearching ? " found, " : open === null ? " in view, " : " on the map, "}
        {flagshipCount} flagship
      </>
    ) : null;

  const header = (
    <PanelHeader
      inputRef={searchInput}
      query={query}
      onQueryChange={changeQuery}
      onQuerySubmit={openBestMatch}
      onClear={clearSearch}
      isSearchOpen={isSearchOpen}
      onSearchOpenChange={setIsSearchOpen}
      status={status}
    />
  );
  const isAwaitingAirport = code !== null && airports === null;
  /** Without a search a phone has no list, only the airport in its sheet. */
  const hasListInPanel = isWide ? showsList : isSearchScreen || haveAirportsFailed || isAwaitingAirport;
  const inSummary = isWide && showsList ? null : lastOpen;
  const mustShowBody = haveAirportsFailed || isAwaitingAirport || (open !== null && hasFailed);

  return (
    <main ref={setFrame} className="airport-chart relative h-app w-full overflow-hidden bg-gray-100 dark:bg-gray-950">
      <MapContainer
        ref={setMap}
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
          openId={open?.id ?? null}
          isAirportOpen={code !== null}
          onAirportsInView={setInView}
          onAirportInView={followMap}
        />
        <AirportMarkers airports={known} drawnId={drawing?.airport.id ?? null} onOpen={openAirport} />
        {drawing && bounds ? (
          <AirportLayer key={drawing.airport.id} drawing={drawing} bounds={bounds} layers={layers} />
        ) : (
          <AirportZoomStages bounds={NO_BOUNDS} />
        )}
      </MapContainer>
      <ZoomControl map={map} />
      <MapActions />
      <MapCredits />
      {showsList && <h1 className="sr-only">{SITE_HEADING}</h1>}
      <AirportPanel
        header={header}
        summary={inSummary === null ? null : <AirportSummary airport={inSummary} />}
        controls={<SheetControls map={map} />}
        fillsHeight={showsList}
        hasSheet={open !== null || haveAirportsFailed || isAwaitingAirport}
        isExpanded={isExpanded || mustShowBody}
        onExpandedChange={setIsExpanded}
        isSearchOpen={isSearchScreen}
      >
        {hasListInPanel ? (
          <div className="px-3 pb-6 md:px-2 md:pb-3">
            {!isSearching && isSearchScreen && status !== null && <ListSummary status={status} />}
            <AirportListBody
              airports={airports === null ? null : listed}
              known={known}
              query={query}
              hasFailed={haveAirportsFailed}
              onRetry={retryAirports}
              onClear={clearSearch}
            />
          </div>
        ) : (
          <AirportDetails notice={inSheet !== null && inSheet.chart.taxiways.length === 0 ? WITHOUT_TAXIWAYS : null}>
            <AirportDetailsBody
              counts={inSheet === null ? null : countLayers(inSheet.records)}
              hasFailed={hasFailed}
              layers={layers}
              onLayersChange={setLayers}
              onRetry={retry}
            />
          </AirportDetails>
        )}
      </AirportPanel>
      <StatusBarShade />
    </main>
  );
}
