const NO_LEADING_ZERO = /^\d[LCR]?$/;

/** A runway or taxiway name written one way everywhere: "4l" is 04L. */
export function closureName(name: string): string {
  const upper = name.toUpperCase();
  return NO_LEADING_ZERO.test(upper) ? `0${upper}` : upper;
}
