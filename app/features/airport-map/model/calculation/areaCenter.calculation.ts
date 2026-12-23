import type { LatLngTuple } from "leaflet";

export function centerOf(path: LatLngTuple[]): LatLngTuple {
  const [originLatitude, originLongitude] = path[0];
  let [area, latitude, longitude] = [0, 0, 0];
  for (let index = 0; index < path.length; index++) {
    const [y1, x1] = [path[index][0] - originLatitude, path[index][1] - originLongitude];
    const next = path[(index + 1) % path.length];
    const [y2, x2] = [next[0] - originLatitude, next[1] - originLongitude];
    const cross = x1 * y2 - x2 * y1;
    area += cross;
    latitude += (y1 + y2) * cross;
    longitude += (x1 + x2) * cross;
  }
  if (area === 0) return path[0];
  return [originLatitude + latitude / (3 * area), originLongitude + longitude / (3 * area)];
}
