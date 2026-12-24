import type L from "leaflet";
import { useEffect, useMemo, useState } from "react";
import { MapContainer } from "react-leaflet";
import { AirportLayer } from "~/features/airport/components/Map/AirportLayer";
import { ZoomControl } from "~/features/airport/components/Map/ZoomControl";
import { LoadFailure } from "~/features/airport/components/Panel/LoadFailure";
import { useAirportDrawing } from "~/features/airport/hooks/useAirportDrawing";
import { useAirportMarkers } from "~/features/airport/hooks/useAirportMarkers";
import { airportBounds } from "~/features/airport/model/calculation/airportBounds.calculation";
import { findByCode } from "~/features/airport/model/calculation/airportSearch.calculation";
import { DEFAULT_LAYERS } from "~/features/airport/model/mapLayer.model";
import { ChartMovement } from "~/features/airport-map/components/ChartMovement";
import { EmbedCamera } from "~/features/embed/components/EmbedCamera";
import { EmbedCredits } from "~/features/embed/components/EmbedCredits";
import { EmbedTheme } from "~/features/embed/components/EmbedTheme";
import type { EmbedMessage, EmbedRequest } from "~/features/embed/model/embed.model";
import { MapTileLayer } from "~/features/flight/components/Map/Element/MapTileLayer";
import { MapWorldConstraint } from "~/features/flight/components/Map/Element/MapWorldConstraint";

type Props = {
  request: EmbedRequest;
};

const START_CENTER: [number, number] = [50, 10];
const START_ZOOM = 4;
const CARD = "rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900";

function tellPageAround(message: EmbedMessage) {
  window.parent.postMessage({ mypreflightMaps: message }, "*");
}

/** One airport for a frame on another page: the map, its zoom buttons and its credits, and nothing that leads elsewhere. */
export function EmbedPage({ request: { code, view, theme } }: Props) {
  const [map, setMap] = useState<L.Map | null>(null);
  const { airports, hasFailed: haveAirportsFailed, retry: retryAirports } = useAirportMarkers();
  const airport = airports === null || code === null ? null : findByCode(airports, code);
  const { drawing, hasFailed: hasDrawingFailed, retry: retryDrawing } = useAirportDrawing(airport?.id ?? null);
  const bounds = useMemo(() => (drawing ? airportBounds(drawing.airport, drawing.records) : null), [drawing]);

  const isUnknown = code === null || (airports !== null && airport === null);
  const hasFailed = haveAirportsFailed || hasDrawingFailed;
  const status: EmbedMessage | null = drawing ? "ready" : hasFailed || isUnknown ? "failed" : null;

  useEffect(() => {
    if (status !== null) tellPageAround(status);
  }, [status]);

  useEffect(() => {
    const leave = ({ key }: KeyboardEvent) => {
      if (key === "Escape") tellPageAround("left");
    };
    window.addEventListener("keydown", leave);
    return () => window.removeEventListener("keydown", leave);
  }, []);

  return (
    <main className="airport-chart relative h-dvh w-full overflow-hidden bg-gray-100 dark:bg-gray-950">
      <MapContainer
        ref={setMap}
        center={view?.center ?? START_CENTER}
        zoom={view?.zoom ?? START_ZOOM}
        zoomSnap={0}
        zoomControl={false}
        attributionControl={false}
        className="z-0 h-full w-full"
      >
        <MapTileLayer />
        <EmbedTheme initial={theme} />
        <MapWorldConstraint />
        <ChartMovement />
        {view === null && bounds && <EmbedCamera bounds={bounds} />}
        {drawing && bounds && <AirportLayer drawing={drawing} bounds={bounds} layers={DEFAULT_LAYERS} />}
      </MapContainer>
      <ZoomControl map={map} panelWidth={0} className="flex" />
      {hasFailed && (
        <div className="absolute inset-0 z-20 grid place-items-center">
          <div className={CARD}>
            <LoadFailure
              message="The airport didn’t load."
              onRetry={haveAirportsFailed ? retryAirports : retryDrawing}
            />
          </div>
        </div>
      )}
      <EmbedCredits />
    </main>
  );
}
