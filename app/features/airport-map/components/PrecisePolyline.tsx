import { createElementObject, createPathComponent } from "@react-leaflet/core";
import L from "leaflet";
import type { PolygonProps, PolylineProps } from "react-leaflet";

type ProjectedPath = {
  _map: L.Map;
};

function projectUnrounded(
  this: ProjectedPath,
  latLngs: L.LatLng[] | L.LatLng[][],
  result: L.Point[][],
  bounds: L.Bounds,
) {
  const origin = this._map.getPixelOrigin();
  const lines = (Array.isArray(latLngs[0]) ? latLngs : [latLngs]) as L.LatLng[][];
  for (const line of lines) {
    const points = line.map((latLng) => {
      const { x, y } = this._map.project(latLng).subtract(origin);
      return new L.Point(Math.round(x * 100) / 100, Math.round(y * 100) / 100);
    });
    for (const point of points) bounds.extend(point);
    result.push(points);
  }
}

const UnroundedPolyline = L.Polyline.extend({ _projectLatlngs: projectUnrounded }) as unknown as typeof L.Polyline;
const UnroundedPolygon = L.Polygon.extend({ _projectLatlngs: projectUnrounded }) as unknown as typeof L.Polygon;

export const PrecisePolyline = createPathComponent<L.Polyline, PolylineProps>(
  function createPrecisePolyline({ positions, ...options }, context) {
    return createElementObject(new UnroundedPolyline(positions, { ...options, smoothFactor: 0 }), context);
  },
  function updatePrecisePolyline(layer, props, previous) {
    if (props.positions !== previous.positions) layer.setLatLngs(props.positions);
  },
);

export const PrecisePolygon = createPathComponent<L.Polygon, PolygonProps>(
  function createPrecisePolygon({ positions, ...options }, context) {
    return createElementObject(new UnroundedPolygon(positions, { ...options, smoothFactor: 0 }), context);
  },
  function updatePrecisePolygon(layer, props, previous) {
    if (props.positions !== previous.positions) layer.setLatLngs(props.positions);
  },
);
