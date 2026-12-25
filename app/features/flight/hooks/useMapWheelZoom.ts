import type L from "leaflet";
import { useEffect, useLayoutEffect, useRef } from "react";
import { createWheelGlide } from "~/shared/lib/wheelGlide";

type Redraw = "every-frame" | "on-rest";

const REST_MS = 140;
const REDRAW_AFTER_LEVELS = 1.2;

type GlidingMap = L.Map & {
  _moveStart: (zoomChanged: boolean, noMoveStart: boolean) => void;
  _move: (center: L.LatLng, zoom: number) => void;
  _moveEnd: (zoomChanged: boolean) => void;
};

type Held = {
  point: L.Point;
  position: L.LatLng;
  mapCenter: L.LatLng;
};

type WheelZoomOptions = {
  redraw?: Redraw;
  around?: () => L.Point | null;
  onZoom?: (zoom: number) => void;
};

export function useMapWheelZoom(map: L.Map, options: WheelZoomOptions = {}) {
  const latest = useRef(options);

  useLayoutEffect(() => {
    latest.current = options;
  });

  useEffect(() => {
    const container = map.getContainer();
    let cursor = map.getSize().divideBy(2);

    let held: Held | null = null;
    let drawnZoom = map.getZoom();
    let restTimer = 0;
    const gliding = map as GlidingMap;

    const rest = () => {
      if (held === null) return;
      held = null;
      gliding._moveEnd(true);
    };

    const scaleTo = (zoom: number, around: L.Point) => {
      if (held !== null && Math.abs(zoom - drawnZoom) > REDRAW_AFTER_LEVELS) rest();
      if (held === null) {
        drawnZoom = map.getZoom();
        gliding._moveStart(true, false);
      }
      const isStillHeld = held?.mapCenter.equals(map.getCenter()) && held.point.distanceTo(around) <= 1;
      const { point, position } =
        held !== null && isStillHeld ? held : { point: around, position: map.containerPointToLatLng(around) };
      const center = map.project(position, zoom).subtract(around).add(map.getSize().divideBy(2));
      gliding._move(map.unproject(center, zoom), zoom);
      held = { point, position, mapCenter: map.getCenter() };
      window.clearTimeout(restTimer);
      restTimer = window.setTimeout(rest, REST_MS);
    };

    const anchor = () => latest.current.around?.() ?? cursor;

    const zoomTo = (zoom: number, around: L.Point) => {
      const limited = Math.min(map.getMaxZoom(), Math.max(map.getMinZoom(), zoom));
      if (limited === map.getZoom()) return;

      if (latest.current.redraw === "on-rest") scaleTo(limited, around);
      else map.setZoomAround(around, limited, { animate: false });
      latest.current.onZoom?.(limited);
    };

    const glide = createWheelGlide({
      container,
      onWheel: (event) => {
        cursor = map.mouseEventToContainerPoint(event);
      },
      room: () => ({
        levelsIn: Math.max(0, map.getMaxZoom() - map.getZoom()),
        levelsOut: Math.max(0, map.getZoom() - map.getMinZoom()),
      }),
      zoomBy: (levels) => zoomTo(map.getZoom() + levels, anchor()),
    });

    const giveWay = () => {
      glide.stop();
      window.clearTimeout(restTimer);
      held = null;
    };

    map.scrollWheelZoom.disable();
    map.on("zoomanim", giveWay);

    return () => {
      glide.remove();
      window.clearTimeout(restTimer);
      map.off("zoomanim", giveWay);
    };
  }, [map]);
}
