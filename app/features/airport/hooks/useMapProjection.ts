import { useState } from "react";
import { MapProjection } from "~/features/airport/model/mapProjection.model";

const KEY = "map-projection";

/** Storage can be closed to a page, and then the choice lasts as long as the page. */
function readChoice(): MapProjection {
  try {
    return window.localStorage.getItem(KEY) === MapProjection.Flat ? MapProjection.Flat : MapProjection.Globe;
  } catch {
    return MapProjection.Globe;
  }
}

function keepChoice(projection: MapProjection) {
  try {
    window.localStorage.setItem(KEY, projection);
  } catch {}
}

/** Globe until someone chooses the flat map, which the browser then remembers. */
export function useMapProjection(): [MapProjection, (projection: MapProjection) => void] {
  const [projection, setProjection] = useState(readChoice);
  const choose = (next: MapProjection) => {
    setProjection(next);
    keepChoice(next);
  };
  return [projection, choose];
}
