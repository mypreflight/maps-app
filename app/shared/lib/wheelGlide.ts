import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import {
  advanceGlide,
  isResting,
  RESTING_GLIDE,
  type WheelKind,
  wheelKind,
  wheelPixels,
  wheelZoomChange,
  type ZoomGlide,
} from "~/shared/lib/wheelZoom";

const FIRST_FRAME_MS = 1000 / 120;
const LONGEST_FRAME_MS = 50;

export type ZoomRoom = {
  levelsIn: number;
  levelsOut: number;
};

type WheelGlideOptions = {
  container: HTMLElement;
  beforeOtherListeners?: boolean;
  accepts?: (event: WheelEvent) => boolean;
  onWheel: (event: WheelEvent) => void;
  room: () => ZoomRoom;
  zoomBy: (levels: number) => void;
};

export type WheelGlide = {
  stop: () => void;
  remove: () => void;
};

export function createWheelGlide({
  container,
  beforeOtherListeners = false,
  accepts = () => true,
  onWheel,
  room,
  zoomBy,
}: WheelGlideOptions): WheelGlide {
  const wheelListener = { passive: false, capture: beforeOtherListeners };
  let glide: ZoomGlide = RESTING_GLIDE;
  let pendingPixels = 0;
  let kind: WheelKind | null = null;
  let lastEventAt = Number.NEGATIVE_INFINITY;
  let lastFrameAt: number | null = null;
  let frame = 0;

  const stop = () => {
    window.cancelAnimationFrame(frame);
    frame = 0;
    lastFrameAt = null;
    pendingPixels = 0;
    glide = RESTING_GLIDE;
  };

  const step = (now: number) => {
    frame = window.requestAnimationFrame(step);
    const elapsed = lastFrameAt === null ? FIRST_FRAME_MS : Math.min(now - lastFrameAt, LONGEST_FRAME_MS);
    lastFrameAt = now;

    const device = kind ?? "trackpad";
    const asked = pendingPixels === 0 ? 0 : wheelZoomChange(pendingPixels, device);
    pendingPixels = 0;

    const { levelsIn, levelsOut } = room();
    const levelsLeft = Math.min(levelsIn, Math.max(-levelsOut, glide.levelsLeft + asked));
    glide = prefersReducedMotion()
      ? RESTING_GLIDE
      : advanceGlide({ levelsLeft, levelsPerMs: glide.levelsPerMs }, elapsed, device);

    const levels = levelsLeft - glide.levelsLeft;
    if (isResting(glide)) stop();
    if (levels !== 0) zoomBy(levels);
  };

  const listen = (event: WheelEvent) => {
    if (!accepts(event)) return;
    event.preventDefault();
    onWheel(event);
    const pixels = wheelPixels(event);
    if (pixels === 0) return;

    const now = performance.now();
    kind = wheelKind(pixels, now - lastEventAt, kind);
    lastEventAt = now;
    pendingPixels += pixels;

    if (frame === 0) frame = window.requestAnimationFrame(step);
  };

  container.addEventListener("wheel", listen, wheelListener);
  container.addEventListener("pointerdown", stop, true);

  return {
    stop,
    remove: () => {
      stop();
      container.removeEventListener("wheel", listen, wheelListener);
      container.removeEventListener("pointerdown", stop, true);
    },
  };
}
