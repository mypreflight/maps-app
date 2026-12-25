import type L from "leaflet";
import type { Map as GlMap } from "maplibre-gl";
import { GLOBE_ENDS_AT_ZOOM, GLOBE_IS_FLAT_FROM_ZOOM } from "~/features/airport/model/mapProjection.model";
import { toLeafletZoom, toMapLibreZoom } from "~/shared/lib/basemapZoom";
import { mapTurn, stopTurning, turnMap } from "~/shared/lib/mapTurn";

export type GlobeView = {
  center: [number, number];
  zoom: number;
};

type FlatView = {
  center: L.LatLng;
  zoom: number;
};

type BasemapLayer = L.Layer & { getMaplibreMap: () => GlMap | null };

const LONGEST_WAIT_FOR_BASEMAP_MS = 800;
const NORTH_MS = 320;

function basemapOf(map: L.Map): GlMap | null {
  let found: GlMap | null = null;
  map.eachLayer((layer) => {
    if ("getMaplibreMap" in layer) found = (layer as BasemapLayer).getMaplibreMap();
  });
  return found;
}

/**
 * Two maps, one place. Far out someone moves the globe, and from GLOBE_ENDS_AT_ZOOM on the flat map, which draws the
 * airports. Whichever map a finger or a wheel started on keeps it until the map rests, and the other one follows it,
 * so a hand never loses the map halfway. They change places only where the globe is already flat, so nothing jumps.
 */
export function joinMaps(
  map: L.Map,
  globe: GlMap,
  start: GlobeView | null,
  onShownChange: (isShown: boolean) => void,
): () => void {
  const flat = map.getContainer();
  const round = globe.getContainer();
  let isGlobeMoved = false;
  let isSyncing = false;
  let isShown: boolean | null = null;
  /** Where the flat map was left. Going back to it, after an airport say, goes back to where the globe was. */
  let leftFlatAt: FlatView | null = null;
  let globeWasAt: GlobeView | null = null;
  let waiting = 0;
  let hasLeft = false;

  const show = (next: boolean) => {
    if (next === isShown) return;
    isShown = next;
    round.dataset.shown = String(next);
    onShownChange(next);
  };

  const giveTo = (side: "globe" | "flat") => {
    isGlobeMoved = side === "globe";
    round.inert = !isGlobeMoved;
    flat.inert = isGlobeMoved;
    if (isGlobeMoved) leftFlatAt = { center: map.getCenter(), zoom: map.getZoom() };
  };

  /** Only when it is about to be seen, because the flat map lays every airport out again. */
  const bringFlat = () => {
    if (globeWasAt === null) return;
    const [lng, lat] = globeWasAt.center;
    isSyncing = true;
    map.setView([lat, lng], toLeafletZoom(globeWasAt.zoom), { animate: false });
    isSyncing = false;
  };

  const followFlat = () => {
    const center = map.getCenter();
    const zoom = map.getZoom();
    const isBack = leftFlatAt !== null && leftFlatAt.zoom === zoom && leftFlatAt.center.equals(center);
    const followed = { center: [center.lng, center.lat] as [number, number], zoom: toMapLibreZoom(zoom) };
    const view = isBack && globeWasAt !== null ? globeWasAt : followed;
    globe.jumpTo({ ...view, bearing: -mapTurn(map) });
  };

  const onFlatMove = () => {
    if (isSyncing) return;
    window.clearTimeout(waiting);
    if (isGlobeMoved) giveTo("flat");
    if (map.getZoom() < GLOBE_ENDS_AT_ZOOM) followFlat();
    show(map.getZoom() < GLOBE_IS_FLAT_FROM_ZOOM);
  };

  const onFlatRest = () => {
    if (isSyncing || isGlobeMoved || map.getZoom() >= GLOBE_IS_FLAT_FROM_ZOOM) return;
    giveTo("globe");
    if (globe.getBearing() !== 0) onGlobeRest();
  };

  /** The globe stays, as a picture of the same place, until the flat map has something to show under it. */
  const handOverToFlat = () => {
    giveTo("flat");
    const hide = () => {
      window.clearTimeout(waiting);
      if (!hasLeft && !isGlobeMoved && map.getZoom() >= GLOBE_IS_FLAT_FROM_ZOOM) show(false);
    };
    waiting = window.setTimeout(hide, LONGEST_WAIT_FOR_BASEMAP_MS);
    basemapOf(map)?.once("idle", hide);
  };

  const onGlobeRest = () => {
    if (!isGlobeMoved || globe.isMoving()) return;
    if (globe.getBearing() !== 0) {
      globe.easeTo({ bearing: 0, duration: NORTH_MS });
      return;
    }
    if (mapTurn(map) !== 0) {
      isSyncing = true;
      stopTurning(map);
      turnMap(map, 0);
      isSyncing = false;
      leftFlatAt = { center: map.getCenter(), zoom: map.getZoom() };
    }
    const { lng, lat } = globe.getCenter();
    globeWasAt = { center: [lng, lat], zoom: globe.getZoom() };
    if (toLeafletZoom(globeWasAt.zoom) < GLOBE_ENDS_AT_ZOOM) return;
    bringFlat();
    handOverToFlat();
  };

  map.on("move zoom turn", onFlatMove);
  map.on("moveend", onFlatRest);
  globe.on("moveend", onGlobeRest);
  giveTo("flat");
  if (start !== null && map.getZoom() < GLOBE_IS_FLAT_FROM_ZOOM) {
    giveTo("globe");
    globe.jumpTo(start);
    show(true);
  } else if (map.getZoom() < GLOBE_IS_FLAT_FROM_ZOOM) {
    followFlat();
    const appear = () => {
      window.clearTimeout(waiting);
      onFlatMove();
      onFlatRest();
    };
    waiting = window.setTimeout(appear, LONGEST_WAIT_FOR_BASEMAP_MS);
    globe.once("idle", appear);
  } else {
    show(false);
  }

  return () => {
    hasLeft = true;
    window.clearTimeout(waiting);
    map.off("move zoom turn", onFlatMove);
    map.off("moveend", onFlatRest);
    globe.off("moveend", onGlobeRest);
    if (isGlobeMoved && flat.isConnected) bringFlat();
    flat.inert = false;
    onShownChange(false);
  };
}
