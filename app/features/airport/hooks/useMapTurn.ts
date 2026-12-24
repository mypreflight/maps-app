import type L from "leaflet";
import { useEffect, useSyncExternalStore } from "react";
import { freeFrame } from "~/features/airport/components/Map/freeFrame";
import {
  afterPinch,
  endTurn,
  makeTurnable,
  mapTurn,
  normalizeDegrees,
  type Pivot,
  pivotAt,
  stopTurning,
  turnMap,
  turnNorthUp,
} from "~/shared/lib/mapTurn";
import { flipLabels } from "~/shared/lib/turnedLabels";

/** How far two fingers twist before the map follows, so a plain pinch leaves north up. */
const TWIST_BEFORE_TURNING = 12;
/** Let go this close to north, the map settles on it. */
const NEARLY_NORTH = 8;
const DEGREES_PER_PIXEL = 0.5;

function fingerAngle([first, second]: TouchList): number {
  return (Math.atan2(second.clientY - first.clientY, second.clientX - first.clientX) * 180) / Math.PI;
}

/** The middle of what the panel leaves free, so what someone looks at stays there. */
export function middlePivot(map: L.Map): Pivot {
  return pivotAt(map, freeFrame(map).getCenter());
}

/** Two fingers turn the map, and so does dragging sideways with Ctrl held. */
export function useMapTurnGestures(map: L.Map | null, frame: HTMLElement | null) {
  useEffect(() => {
    if (map === null || frame === null) return;
    const release = makeTurnable(map, frame);
    const listeners = new AbortController();
    const { signal } = listeners;
    let lastAngle: number | null = null;
    let twisted = 0;
    let isTurning = false;
    let waiting = 0;
    let nextFrame = 0;

    /** A phone reports its fingers more often than it draws, so the turn waits for the next frame. */
    const turnWaiting = () => {
      window.cancelAnimationFrame(nextFrame);
      nextFrame = 0;
      if (waiting !== 0) turnMap(map, mapTurn(map) + waiting);
      waiting = 0;
    };

    const settle = () => {
      if (Math.abs(mapTurn(map)) < NEARLY_NORTH && mapTurn(map) !== 0) turnNorthUp(map, middlePivot(map));
      else endTurn(map);
    };

    const startTwist = (event: TouchEvent) => {
      if (event.touches.length !== 2) return;
      stopTurning(map);
      lastAngle = fingerAngle(event.touches);
      twisted = 0;
      isTurning = false;
    };

    const twist = (event: TouchEvent) => {
      if (lastAngle === null || event.touches.length !== 2) return;
      const angle = fingerAngle(event.touches);
      const change = normalizeDegrees(angle - lastAngle);
      lastAngle = angle;
      twisted += change;
      if (!isTurning) {
        isTurning = Math.abs(twisted) > TWIST_BEFORE_TURNING;
        return;
      }
      waiting += change;
      if (nextFrame === 0) nextFrame = window.requestAnimationFrame(turnWaiting);
    };

    const endTwist = () => {
      if (lastAngle === null) return;
      lastAngle = null;
      turnWaiting();
      if (isTurning || mapTurn(map) !== 0) afterPinch(map, settle);
      isTurning = false;
    };

    const startDrag = (event: MouseEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      event.stopPropagation();
      stopTurning(map);
      const drag = new AbortController();
      const pivot = middlePivot(map);
      let lastX = event.clientX;
      let hasTurned = false;
      const move = ({ clientX }: MouseEvent) => {
        if (clientX === lastX) return;
        hasTurned = true;
        turnMap(map, mapTurn(map) + (clientX - lastX) * DEGREES_PER_PIXEL, pivot);
        lastX = clientX;
      };
      const drop = () => {
        drag.abort();
        if (hasTurned) settle();
      };
      window.addEventListener("mousemove", move, { signal: drag.signal });
      window.addEventListener("mouseup", drop, { signal: drag.signal });
      signal.addEventListener("abort", () => drag.abort(), { signal: drag.signal });
    };

    /** A Mac opens the context menu on Ctrl and a click, and a turn must not press what is under the pointer. */
    const swallow = (event: MouseEvent) => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      event.stopPropagation();
    };

    const flipOver = () => flipLabels(map);
    const surface = map.getContainer();
    surface.addEventListener("touchstart", startTwist, { signal, capture: true, passive: true });
    window.addEventListener("touchmove", twist, { signal, capture: true, passive: true });
    window.addEventListener("touchend", endTwist, { signal, capture: true });
    window.addEventListener("touchcancel", endTwist, { signal, capture: true });
    surface.addEventListener("mousedown", startDrag, { signal, capture: true });
    surface.addEventListener("click", swallow, { signal, capture: true });
    surface.addEventListener("contextmenu", swallow, { signal, capture: true });
    map.on("turn", flipOver);

    return () => {
      listeners.abort();
      window.cancelAnimationFrame(nextFrame);
      map.off("turn", flipOver);
      release();
    };
  }, [map, frame]);
}

export function useIsTurned(map: L.Map | null): boolean {
  return useSyncExternalStore(
    (onChange) => {
      map?.on("turn", onChange);
      return () => {
        map?.off("turn", onChange);
      };
    },
    () => map !== null && mapTurn(map) !== 0,
    () => false,
  );
}
