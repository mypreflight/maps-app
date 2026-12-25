import { createElementObject, createPathComponent } from "@react-leaflet/core";
import L from "leaflet";
import type { PolygonProps, PolylineProps } from "react-leaflet";

type PrecisePath = {
  _map: L.Map;
  _renderer: { _bounds: L.Bounds };
  _rings: L.Point[][];
  _parts: L.Point[][];
};

type Clip = (this: PrecisePath) => void;

type LatLngLines = L.LatLng[] | L.LatLng[][];

const linesAtZoomZero = new WeakMap<LatLngLines, L.Point[][]>();
const boundsOfRing = new WeakMap<L.Point[], L.Bounds>();

function projectedAtZoomZero(map: L.Map, latLngs: LatLngLines): L.Point[][] {
  const known = linesAtZoomZero.get(latLngs);
  if (known !== undefined) return known;
  const lines = (Array.isArray(latLngs[0]) ? latLngs : [latLngs]) as L.LatLng[][];
  const projected = lines.map((line) => line.map((latLng) => map.project(latLng, 0)));
  linesAtZoomZero.set(latLngs, projected);
  return projected;
}

function projectUnrounded(this: PrecisePath, latLngs: LatLngLines, result: L.Point[][], bounds: L.Bounds) {
  const origin = this._map.getPixelOrigin();
  const scale = this._map.getZoomScale(this._map.getZoom(), 0);
  for (const line of projectedAtZoomZero(this._map, latLngs)) {
    const ringBounds = L.bounds([]);
    const ring = line.map(({ x, y }) => {
      const point = new L.Point(
        Math.round((x * scale - origin.x) * 100) / 100,
        Math.round((y * scale - origin.y) * 100) / 100,
      );
      ringBounds.extend(point);
      return point;
    });
    if (ringBounds.isValid()) bounds.extend(ringBounds);
    boundsOfRing.set(ring, ringBounds);
    result.push(ring);
  }
}

function clippingOnlyAtTheEdge(clip: Clip): Clip {
  return function clipPoints(this: PrecisePath) {
    const drawn = this._renderer._bounds;
    const rings = this._rings;
    const isInside = (ring: L.Point[]) => {
      const bounds = boundsOfRing.get(ring);
      return bounds?.isValid() === true && drawn.contains(bounds);
    };
    const inside = rings.filter(isInside);
    this._rings = rings.filter((ring) => !isInside(ring));
    clip.call(this);
    this._rings = rings;
    this._parts.push(...inside);
  };
}

const { _clipPoints: clipLines } = L.Polyline.prototype as unknown as { _clipPoints: Clip };
const { _clipPoints: clipPolygons } = L.Polygon.prototype as unknown as { _clipPoints: Clip };

const UnroundedPolyline = L.Polyline.extend({
  _projectLatlngs: projectUnrounded,
  _clipPoints: clippingOnlyAtTheEdge(clipLines),
}) as unknown as typeof L.Polyline;
const UnroundedPolygon = L.Polygon.extend({
  _projectLatlngs: projectUnrounded,
  _clipPoints: clippingOnlyAtTheEdge(clipPolygons),
}) as unknown as typeof L.Polygon;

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
