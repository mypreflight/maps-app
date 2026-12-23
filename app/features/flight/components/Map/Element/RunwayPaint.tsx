import L from "leaflet";
import { useMemo } from "react";
import { SVGOverlay, useMap } from "react-leaflet";
import type { Ring } from "~/features/runway/model/runwayMarkings.model";

const PAINT_ZOOM = 22;

type PaintLayer = {
  key: string;
  className: string;
  rings: Ring[];
};

type Props = {
  polygon: [number, number][];
  layers: PaintLayer[];
};

export function RunwayPaint({ polygon, layers }: Props) {
  const map = useMap();
  const frame = useMemo(() => {
    const bounds = L.latLngBounds(polygon);
    const origin = map.project(bounds.getNorthWest(), PAINT_ZOOM);
    const size = map.project(bounds.getSouthEast(), PAINT_ZOOM).subtract(origin);

    return { bounds, origin, viewBox: `0 0 ${size.x.toFixed(2)} ${size.y.toFixed(2)}` };
  }, [map, polygon]);
  const toPath = (rings: Ring[]) =>
    rings
      .map(
        (ring) =>
          `M${ring
            .map((point) => {
              const projected = map.project(point, PAINT_ZOOM).subtract(frame.origin);
              return `${projected.x.toFixed(2)} ${projected.y.toFixed(2)}`;
            })
            .join("L")}Z`,
      )
      .join("");

  return (
    <SVGOverlay
      key={frame.viewBox}
      bounds={frame.bounds}
      attributes={{ viewBox: frame.viewBox, preserveAspectRatio: "none", "pointer-events": "none" }}
    >
      {layers.map((layer) =>
        layer.rings.length > 0 ? <path key={layer.key} className={layer.className} d={toPath(layer.rings)} /> : null,
      )}
    </SVGOverlay>
  );
}
