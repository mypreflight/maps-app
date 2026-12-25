export const WHEEL_ZOOM_RATE = 1 / 700;
export const TRACKPAD_ZOOM_RATE = 1 / 160;
const INERTIA_MS: Record<WheelKind, number> = { wheel: 120, trackpad: 80 };
const SETTLED_LEVELS = 0.001;
const MOST_LEVELS_PER_FRAME = 0.9;

const WHEEL_NOTCH_PIXELS = 4.000244140625;
const LINE_PIXELS = 40;
const MAX_SCALE_PER_FRAME = 2;
const GESTURE_GAP_MS = 400;
const NOTCH_PIXELS = 50;

export type WheelKind = "wheel" | "trackpad";

export function wheelPixels(event: WheelEvent): number {
  const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * LINE_PIXELS : event.deltaY;

  return event.shiftKey ? pixels / 4 : pixels;
}

export function wheelKind(pixels: number, msSinceLastEvent: number, previous: WheelKind | null): WheelKind {
  if (pixels % WHEEL_NOTCH_PIXELS === 0) return "wheel";
  if (Math.abs(pixels) < 4) return "trackpad";
  if (previous !== null && msSinceLastEvent <= GESTURE_GAP_MS) return previous;

  return Math.abs(pixels) >= NOTCH_PIXELS ? "wheel" : "trackpad";
}

export function wheelZoomChange(pixels: number, kind: WheelKind): number {
  const rate = kind === "wheel" && Math.abs(pixels) > WHEEL_NOTCH_PIXELS ? WHEEL_ZOOM_RATE : TRACKPAD_ZOOM_RATE;
  const levels = Math.log2(MAX_SCALE_PER_FRAME / (1 + Math.exp(-Math.abs(pixels * rate))));

  return pixels < 0 ? levels : -levels;
}

export type ZoomGlide = {
  levelsLeft: number;
  levelsPerMs: number;
};

export const RESTING_GLIDE: ZoomGlide = { levelsLeft: 0, levelsPerMs: 0 };

export function isResting({ levelsLeft, levelsPerMs }: ZoomGlide): boolean {
  return levelsLeft === 0 && levelsPerMs === 0;
}

export function advanceGlide({ levelsLeft, levelsPerMs }: ZoomGlide, elapsedMs: number, kind: WheelKind): ZoomGlide {
  const stiffness = 2 / INERTIA_MS[kind];
  const fastestWithoutOvershoot = stiffness * levelsLeft;
  const isTooFast = levelsPerMs * levelsLeft >= 0 && Math.abs(levelsPerMs) > Math.abs(fastestWithoutOvershoot);
  const speed = isTooFast ? fastestWithoutOvershoot : levelsPerMs;
  const decay = Math.exp(-stiffness * elapsedMs);
  const drift = (speed - stiffness * levelsLeft) * elapsedMs;
  const next = { levelsLeft: (levelsLeft - drift) * decay, levelsPerMs: (speed - stiffness * drift) * decay };
  const isSettled =
    Math.abs(next.levelsLeft) < SETTLED_LEVELS && Math.abs(next.levelsPerMs) < SETTLED_LEVELS * stiffness;

  return isSettled ? RESTING_GLIDE : next;
}

export function trackpadPixels(levels: number): number {
  const distance = Math.min(Math.abs(levels), MOST_LEVELS_PER_FRAME);
  const pixels = -Math.log(MAX_SCALE_PER_FRAME / 2 ** distance - 1) / TRACKPAD_ZOOM_RATE;

  return levels > 0 ? -pixels : pixels;
}
