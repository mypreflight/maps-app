export type Glide = {
  value: number;
  velocity: number;
};

/** How quickly a glide closes in, per second. It is all but there after ten times its inverse. */
const PULL = 4.5;

/** One step towards the target. The target may move on the way: the speed carries over, so nothing jerks. */
export function glideTowards({ value, velocity }: Glide, target: number, seconds: number): Glide {
  const offset = value - target;
  const drift = velocity + PULL * offset;
  const left = Math.exp(-PULL * seconds);
  return {
    value: target + (offset + drift * seconds) * left,
    velocity: (velocity - PULL * drift * seconds) * left,
  };
}
