export function runwaySurfaceClass(closed: boolean, confirmed: boolean, flown: boolean, inUse: boolean): string {
  if (closed) {
    return "rw-surface rw-surface--closed";
  }
  if (confirmed) {
    return "rw-surface rw-surface--confirmed";
  }
  if (flown) {
    return "rw-surface rw-surface--flight";
  }

  return inUse ? "rw-surface rw-surface--in-use" : "rw-surface";
}
