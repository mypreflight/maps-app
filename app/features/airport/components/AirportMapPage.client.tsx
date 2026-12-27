import L from "leaflet";
import type { Map as GlMap } from "maplibre-gl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapContainer } from "react-leaflet";
import { useLocation, useNavigate } from "react-router";
import { SITE_HEADING, SITE_HEADLINE } from "~/consts";
import { AirportGlobe } from "~/features/airport/components/Map/AirportGlobe";
import { AirportLayer } from "~/features/airport/components/Map/AirportLayer";
import { AirportMarkers } from "~/features/airport/components/Map/AirportMarkers";
import { FiltersButton } from "~/features/airport/components/Map/FiltersButton";
import { FiltersMenu } from "~/features/airport/components/Map/FiltersMenu";
import { MapActions } from "~/features/airport/components/Map/MapActions";
import { MapCamera } from "~/features/airport/components/Map/MapCamera";
import { MapCredits } from "~/features/airport/components/Map/MapCredits";
import { SheetControls } from "~/features/airport/components/Map/SheetControls";
import { StatusBarShade } from "~/features/airport/components/Map/StatusBarShade";
import { ZoomControl } from "~/features/airport/components/Map/ZoomControl";
import { AirportDetails } from "~/features/airport/components/Panel/AirportDetails";
import { AirportListBody } from "~/features/airport/components/Panel/AirportListBody";
import { AirportPanel } from "~/features/airport/components/Panel/AirportPanel";
import { AirportSummary } from "~/features/airport/components/Panel/AirportSummary";
import { AtisReports } from "~/features/airport/components/Panel/AtisReports";
import { FiltersDrawer } from "~/features/airport/components/Panel/FiltersDrawer";
import { NotamReports } from "~/features/airport/components/Panel/NotamReports";
import { PanelHeader } from "~/features/airport/components/Panel/PanelHeader";
import { UndrawnClosures } from "~/features/airport/components/Panel/UndrawnClosures";
import { WeatherReports } from "~/features/airport/components/Panel/WeatherReports";
import { useAirportDrawing } from "~/features/airport/hooks/useAirportDrawing";
import { useAirportMarkers } from "~/features/airport/hooks/useAirportMarkers";
import { useGroundReport } from "~/features/airport/hooks/useGroundReport";
import { useIsZoomedIn } from "~/features/airport/hooks/useIsZoomedIn";
import { useMapProjection } from "~/features/airport/hooks/useMapProjection";
import { useMapTurnGestures } from "~/features/airport/hooks/useMapTurn";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { AirportTab } from "~/features/airport/model/airportTab.model";
import { airportBounds } from "~/features/airport/model/calculation/airportBounds.calculation";
import { bestMatch, findByCode, searchAirports } from "~/features/airport/model/calculation/airportSearch.calculation";
import { countLayers } from "~/features/airport/model/calculation/layerCounts.calculation";
import { type ClosureSource, ClosureSourceKind } from "~/features/airport/model/closure.model";
import { DEFAULT_LAYERS, type MapLayer } from "~/features/airport/model/mapLayer.model";
import { MapProjection } from "~/features/airport/model/mapProjection.model";
import { airportTitle } from "~/features/airport/model/mapper/airportHead.mapper";
import { countAirports } from "~/features/airport/model/mapper/airportText.mapper";
import { DRAWN_FROM_ZOOM } from "~/features/airport/model/mapView.model";
import type { PanelView } from "~/features/airport/model/panelView.model";
import { AirportZoomStages } from "~/features/airport-map/components/AirportZoomStages";
import { ChartMovement } from "~/features/airport-map/components/ChartMovement";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";
import { MapWorldConstraint } from "~/features/flight/components/Map/Element/MapWorldConstraint";
import type { Runway } from "~/features/runway";
import { SHELL_BARS_QUERY, useMediaQuery } from "~/shared/hooks/useMediaQuery";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";

type ShownNotamClosures = {
  airportId: string | null;
  isShown: boolean;
};

/** The tab someone opened, and the ATIS or NOTAM they asked for there. It lasts while its airport is open. */
type OpenedTab = {
  code: string | null;
  tab: AirportTab;
  asked: ClosureSource | null;
  askedAt: number;
};

type Props = {
  code: string | null;
  /** The airport the page was built for, known before the airports load. */
  builtAirport?: AirportMarker | null;
};

const NO_AIRPORTS: AirportMarker[] = [];
const NOTHING_ASKED: OpenedTab = { code: null, tab: "info", asked: null, askedAt: 0 };
/** With no airport drawn, the zoom stages only fade the names of the airports in. */
const NO_BOUNDS = L.latLngBounds([0, 0], [0, 0]);
const NO_RUNWAYS: Runway[] = [];
const START_CENTER: [number, number] = [50, 10];
const START_ZOOM = 4;
const WITHOUT_TAXIWAYS = "Taxiways aren’t in yet. The map shows runways, terminals and stands.";

export function AirportMapPage({ code, builtAirport = null }: Props) {
  const navigate = useNavigate();
  const { key: visit, state: arrival } = useLocation();
  const isWide = useMediaQuery(SHELL_BARS_QUERY);
  const { airports, hasFailed: haveAirportsFailed, retry: retryAirports } = useAirportMarkers();
  const [query, setQuery] = useState("");
  const [isEnterWaiting, setIsEnterWaiting] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  /** The built page already shows its airport, so the sheet starts where that left it. */
  const [view, setView] = useState<PanelView>(builtAirport === null ? "hidden" : "airport");
  const isOpenedByMap = useRef(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  const [frame, setFrame] = useState<HTMLElement | null>(null);
  useMapTurnGestures(map, frame);
  const [projection, setProjection] = useMapProjection();
  const [isProjectionChosen, setIsProjectionChosen] = useState(false);
  const [canDrawGlobe, setCanDrawGlobe] = useState(true);
  const [globe, setGlobe] = useState<GlMap | null>(null);
  /** A link comes down on the flat map. The globe joins it afterwards, or both would be drawn on every frame. */
  const [isComingDown, setIsComingDown] = useState(() => code !== null && !prefersReducedMotion());
  const isGlobeWanted = canDrawGlobe && projection === MapProjection.Globe && !isComingDown;
  const [layers, setLayers] = useState<MapLayer[]>(DEFAULT_LAYERS);

  const [built] = useState(() => (builtAirport === null ? NO_AIRPORTS : [builtAirport]));
  const known = airports ?? built;
  const open = useMemo(() => (code === null ? null : findByCode(known, code)), [known, code]);
  const { place, drawing, hasFailed, retry } = useAirportDrawing(open?.id ?? null);
  const [isDrawnFromFarOut, setIsDrawnFromFarOut] = useState(false);
  const isNear = useIsZoomedIn(map, DRAWN_FROM_ZOOM);
  const drawn = isNear || isDrawnFromFarOut ? drawing : null;
  const bounds = useMemo(() => (place ? airportBounds(place.airport, place.records) : null), [place]);

  /** Closed ground must not stay hidden unnoticed, so every airport opens with it shown. */
  const [notamClosuresFor, setNotamClosuresFor] = useState<ShownNotamClosures>({ airportId: null, isShown: true });
  const openId = open?.id ?? null;
  if (notamClosuresFor.airportId !== openId) setNotamClosuresFor({ airportId: openId, isShown: true });
  const showsNotamClosures = notamClosuresFor.airportId !== openId || notamClosuresFor.isShown;
  const signedIn = useGroundReport(openId, drawing, showsNotamClosures);
  /** Signing in comes back to the tab it began on. */
  const [opened, setOpened] = useState<OpenedTab>(() => ({
    code,
    tab: (arrival as { tab?: AirportTab } | null)?.tab ?? "info",
    asked: null,
    askedAt: 0,
  }));

  useEffect(() => {
    if (code !== null) setOpened((current) => (current.code === code ? current : { ...NOTHING_ASKED, code }));
  }, [code]);

  const openTab = (tab: AirportTab) => setOpened({ ...NOTHING_ASKED, code, tab });
  const openSource = useCallback(
    (asked: ClosureSource) => {
      setOpened({
        code,
        tab: asked.kind === ClosureSourceKind.Atis ? "atis" : "notams",
        asked,
        askedAt: Date.now(),
      });
      setView("airport");
    },
    [code],
  );
  const askedFor = (kind: ClosureSourceKind) =>
    opened.asked?.kind === kind ? { id: opened.asked.id, key: String(opened.askedAt) } : null;
  const askedAtis = askedFor(ClosureSourceKind.Atis);
  const askedNotam = askedFor(ClosureSourceKind.Notam);

  /** A phone's sheet still shows these while it goes down, after the airport has closed. */
  const [lastOpen, setLastOpen] = useState(open);
  const [lastDrawing, setLastDrawing] = useState(drawing);
  if (open !== null && open !== lastOpen) setLastOpen(open);
  if (drawing !== null && drawing !== lastDrawing) setLastDrawing(drawing);
  const inSheet = open === null ? lastDrawing : drawing;

  const isSearching = query.trim() !== "";
  const found = isSearching ? searchAirports(known, query) : NO_AIRPORTS;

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

  /** A phone's sheet comes up for an airport someone picked. One the map came upon leaves the map its room. */
  // biome-ignore lint/correctness/useExhaustiveDependencies: a sheet hidden by hand stays hidden until someone goes to an airport, even the open one
  useEffect(() => {
    const next = open !== null && !isOpenedByMap.current ? "airport" : "hidden";
    isOpenedByMap.current = false;
    setView((current) => (isWide && current === "filters" ? current : next));
  }, [open?.id, visit]);

  /** An airport that didn't load can be tried again from the sheet, whatever it showed. */
  useEffect(() => {
    if (hasFailed) setView("airport");
  }, [hasFailed]);

  useEffect(() => {
    if (view !== "filters") return;
    const close = ({ key }: KeyboardEvent) => {
      if (key === "Escape") setView("airport");
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [view]);

  const followMap = useCallback(
    (airport: AirportMarker | null) => {
      isOpenedByMap.current = airport !== null;
      navigate(airport === null ? "/" : `/${airport.icaoCode}`, { replace: true });
    },
    [navigate],
  );

  const giveUpGlobe = useCallback(() => setCanDrawGlobe(false), []);

  const changeProjection = (next: MapProjection) => {
    setIsProjectionChosen(true);
    setProjection(next);
  };
  /** Up close the two are the same, so an open airport leaves nothing to switch. */
  const switchable = canDrawGlobe && code === null ? projection : null;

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

  /** With nothing typed the search gives way to the map as soon as the map is touched. */
  useEffect(() => {
    if (map === null || !isSearchOpen || isSearching) return;
    const close = () => {
      setIsSearchOpen(false);
      searchInput.current?.blur();
    };
    const surfaces = [map.getContainer(), ...(globe === null ? [] : [globe.getContainer()])];
    for (const surface of surfaces) surface.addEventListener("pointerdown", close);
    return () => {
      for (const surface of surfaces) surface.removeEventListener("pointerdown", close);
    };
  }, [map, globe, isSearchOpen, isSearching]);

  const changeQuery = (next: string) => {
    setQuery(next);
    setIsEnterWaiting(false);
  };

  const clearSearch = () => {
    changeQuery("");
    searchInput.current?.focus();
  };

  const status = airports !== null && isSearching && found.length > 0 ? `${countAirports(found.length)} found` : null;

  const header = (
    <PanelHeader
      inputRef={searchInput}
      query={query}
      onQueryChange={changeQuery}
      onQuerySubmit={openBestMatch}
      onClear={clearSearch}
      isSearchOpen={isSearchOpen}
      onSearchOpenChange={setIsSearchOpen}
      hasResults={isSearching}
      status={status}
    />
  );
  const isAwaitingAirport = code !== null && open === null && airports === null;
  const hasList = isSearching || haveAirportsFailed || isAwaitingAirport;
  const inSummary = isWide && hasList ? null : lastOpen;
  const mustShowList = haveAirportsFailed || isAwaitingAirport;
  const shownView = mustShowList ? "airport" : view;

  const counts = useMemo(() => (drawing === null ? null : countLayers(drawing.records)), [drawing]);
  const isFiltering = shownView === "filters";
  const closeFilters = () => setView("airport");
  const filtersButton = open !== null && !hasFailed && !mustShowList && (
    <FiltersButton
      isLoading={counts === null}
      isOpen={isFiltering}
      onClick={() => setView(isFiltering ? "airport" : "filters")}
    />
  );
  const hasFilters = open !== null && counts !== null && !mustShowList;
  const notamClosures =
    open === null || signedIn === null
      ? undefined
      : {
          count: signedIn.notamClosureCount,
          isShown: showsNotamClosures,
          onChange: (isShown: boolean) => setNotamClosuresFor({ airportId: open.id, isShown }),
        };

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
          isLoaded={drawing !== null}
          haveAirportsFailed={haveAirportsFailed}
          onAirportInView={followMap}
          onDrawFromFarOut={setIsDrawnFromFarOut}
          onComingDownChange={setIsComingDown}
        />
        <AirportMarkers airports={known} drawnId={drawn?.airport.id ?? null} onOpen={openAirport} />
        {drawn && bounds ? (
          <AirportLayer
            key={drawn.airport.id}
            drawing={drawn}
            bounds={bounds}
            layers={layers}
            report={signedIn?.ground}
            onOpenSource={openSource}
          />
        ) : (
          <AirportZoomStages bounds={NO_BOUNDS} />
        )}
      </MapContainer>
      {map !== null && isGlobeWanted && (
        <AirportGlobe
          map={map}
          airports={known}
          isFirstView={!isProjectionChosen && code === null}
          onOpen={openAirport}
          onShownChange={setGlobe}
          onFail={giveUpGlobe}
        />
      )}
      <ZoomControl map={map} globe={globe}>
        {isWide && filtersButton}
        {isWide && hasFilters && isFiltering && (
          <FiltersMenu counts={counts} layers={layers} onChange={setLayers} notamClosures={notamClosures} />
        )}
      </ZoomControl>
      <MapActions projection={switchable} onProjectionChange={changeProjection} />
      <MapCredits />
      {open === null && <h1 className="sr-only">{SITE_HEADING}</h1>}
      <AirportPanel
        header={header}
        summary={inSummary === null ? null : <AirportSummary airport={inSummary} />}
        controls={
          <SheetControls
            map={map}
            projection={switchable}
            onProjectionChange={changeProjection}
            hasHandle={open !== null}
            filters={!isWide && filtersButton}
          />
        }
        filters={
          !isWide && hasFilters ? (
            <FiltersDrawer
              counts={counts}
              layers={layers}
              onChange={setLayers}
              notamClosures={notamClosures}
              onDone={closeFilters}
            />
          ) : null
        }
        hasSheet={open !== null || haveAirportsFailed || isAwaitingAirport}
        view={shownView}
        onViewChange={setView}
        hasResults={isWide && isSearching}
        isSearchOpen={!isWide && isSearching}
      >
        {hasList ? (
          <div className="px-3 pb-6 md:px-2 md:pb-2">
            <AirportListBody
              airports={airports === null ? null : found}
              known={known}
              query={query}
              hasFailed={haveAirportsFailed}
              onRetry={retryAirports}
              onClear={clearSearch}
            />
          </div>
        ) : (
          inSummary !== null && (
            <AirportDetails
              key={inSummary.id}
              airport={inSummary}
              tab={opened.tab}
              onTabChange={openTab}
              reports={
                signedIn === null
                  ? null
                  : {
                      weather: <WeatherReports weather={signedIn.reports.weather} />,
                      atis: (
                        <AtisReports
                          reports={signedIn.reports}
                          atis={signedIn.atis}
                          runways={drawing?.records.runways ?? NO_RUNWAYS}
                          asked={askedAtis && { reportId: askedAtis.id, key: askedAtis.key }}
                        />
                      ),
                      notams: (
                        <NotamReports
                          icaoCode={inSummary.icaoCode}
                          reports={signedIn.reports}
                          asked={askedNotam && { notamId: askedNotam.id, key: askedNotam.key }}
                        />
                      ),
                    }
              }
              closures={
                signedIn !== null &&
                drawing !== null && (
                  <UndrawnClosures
                    undrawn={signedIn.ground.closed.undrawn}
                    unread={signedIn.closures.unread}
                    isMissingNotams={signedIn.closures.isMissingNotams}
                    onOpenSource={openSource}
                  />
                )
              }
              notice={inSheet !== null && inSheet.chart.taxiways.length === 0 ? WITHOUT_TAXIWAYS : null}
              hasFailed={hasFailed}
              onRetry={retry}
            />
          )
        )}
      </AirportPanel>
      <StatusBarShade />
    </main>
  );
}
