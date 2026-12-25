export type Glide = {
  value: number;
  velocity: number;
};

/** Zoom levels a second. Any faster, and each frame differs so much from the last that it reads as a jump. */
const TOP_SPEED = 5.5;
/** How quickly the speed follows what is asked of it, and how early a glide slows down, both per second. */
const EAGERNESS = 9;
const SLOWDOWN = 3.6;

/** One step towards the target: it picks up speed, keeps it, and slows down into the target without overshooting. */
export function glideTowards({ value, velocity }: Glide, target: number, seconds: number): Glide {
  const wanted = Math.min(TOP_SPEED, Math.max(-TOP_SPEED, (target - value) * SLOWDOWN));
  const next = wanted + (velocity - wanted) * Math.exp(-EAGERNESS * seconds);
  const step = next * seconds;
  const isPast = Math.abs(step) >= Math.abs(target - value);
  return isPast ? { value: target, velocity: 0 } : { value: value + step, velocity: next };
}
