import "~/shared/lib/maplibreSetup";
import { useThemeMode } from "flowbite-react";
import type L from "leaflet";
import { Map as GlMap } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { bindGlobeAirports } from "~/features/airport/components/Map/globeAirports";
import { joinMaps } from "~/features/airport/components/Map/globeHandover";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { DIAMOND_IMAGE, diamondImage, globeStyle } from "~/features/airport/model/mapper/globeStyle.mapper";
import { GLOBE_START } from "~/features/airport/model/mapView.model";
import { minimumGlobeZoom, zoomShowingSilhouette } from "~/shared/lib/globeCamera";
import { type BasemapStyles, loadBasemapStyles } from "~/shared/lib/versatilesBasemap";
import { TRACKPAD_ZOOM_RATE, WHEEL_ZOOM_RATE } from "~/shared/lib/wheelZoom";

type Props = {
  map: L.Map;
  airports: AirportMarker[];
  /** Whether the site opens on the globe, which then shows its own first view instead of the flat map's. */
  isFirstView: boolean;
  onOpen: (airport: AirportMarker) => void;
  /** The globe while it is what someone sees, and null while the flat map is. */
  onShownChange: (globe: GlMap | null) => void;
  /** Without WebGL or the basemap there is only the flat map. */
  onFail: () => void;
};

const MAX_ZOOM = 16;

function createGlobe(container: HTMLElement): GlMap {
  const globe = new GlMap({
    container,
    attributionControl: false,
    dragRotate: false,
    pitchWithRotate: false,
    maxZoom: MAX_ZOOM,
  });
  // A new style drops the pictures added to the one before it, so this answers each time one is asked for.
  globe.setMissingStyleImageResolver((id) => {
    if (id === DIAMOND_IMAGE) globe.addImage(id, diamondImage(), { sdf: true });
  });
  globe.touchZoomRotate.disableRotation();
  globe.touchPitch.disable();
  globe.keyboard.disableRotation();
  globe.scrollZoom.setWheelZoomRate(WHEEL_ZOOM_RATE);
  globe.scrollZoom.setZoomRate(TRACKPAD_ZOOM_RATE);
  return globe;
}

function limitZoomOut(globe: GlMap) {
  const { clientHeight } = globe.getContainer();
  if (clientHeight > 0) globe.setMinZoom(minimumGlobeZoom(clientHeight));
}

function startView(globe: GlMap) {
  const { clientWidth, clientHeight } = globe.getContainer();
  const { center, radiusPerHeight } = GLOBE_START[clientWidth > clientHeight ? "landscape" : "portrait"];
  return { center, zoom: zoomShowingSilhouette(radiusPerHeight * clientHeight, center[1], clientHeight) };
}

/** The far view as a globe, over the flat map. `joinMaps` says which of the two is seen and moved. */
export function AirportGlobe({ map, airports, isFirstView, onOpen, onShownChange, onFail }: Props) {
  const { computedMode } = useThemeMode();
  const theme = computedMode === "dark" ? "dark" : "light";
  const container = useRef<HTMLDivElement>(null);
  const [opensSite] = useState(isFirstView);
  const [styles, setStyles] = useState<BasemapStyles | null>(null);
  const [globe, setGlobe] = useState<GlMap | null>(null);

  useEffect(() => {
    let isLeft = false;
    let created: GlMap | null = null;
    loadBasemapStyles().then((loaded) => {
      if (isLeft || container.current === null) return;
      if (loaded === null) {
        onFail();
        return;
      }
      try {
        created = createGlobe(container.current);
      } catch (error) {
        console.error("Cannot draw the globe", error);
        onFail();
        return;
      }
      setStyles(loaded);
      setGlobe(created);
    });
    return () => {
      isLeft = true;
      setGlobe(null);
      created?.remove();
    };
  }, [onFail]);

  useEffect(() => {
    if (globe !== null && styles !== null) globe.setStyle(globeStyle(styles, theme, airports));
  }, [globe, styles, theme, airports]);

  useEffect(() => {
    if (globe === null) return;
    const limit = () => limitZoomOut(globe);
    limit();
    globe.on("resize", limit);
    const start = opensSite ? startView(globe) : null;
    const leave = joinMaps(map, globe, start, (isShown) => onShownChange(isShown ? globe : null));
    return () => {
      globe.off("resize", limit);
      leave();
    };
  }, [globe, map, opensSite, onShownChange]);

  useEffect(() => {
    if (globe !== null) return bindGlobeAirports(globe, airports, onOpen);
  }, [globe, airports, onOpen]);

  return (
    <div
      ref={container}
      data-shown={opensSite ? "true" : "false"}
      className="airport-globe absolute! inset-0 z-1 bg-gray-100 dark:bg-gray-950"
    />
  );
}
