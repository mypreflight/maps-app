import "~/shared/lib/maplibreSetup";
import { MaplibreGL } from "@maplibre/maplibre-gl-leaflet";
import L from "leaflet";
import type { Map as GlMap } from "maplibre-gl";
import { composeGlobeStyle, type GlobeOverlay, type GlobeStyle } from "~/shared/lib/globeStyle";
import { type BasemapStyles, type BasemapTheme, loadBasemapStyles } from "~/shared/lib/versatilesBasemap";

export type BasemapLook = {
  theme: BasemapTheme;
  overlay: GlobeOverlay;
  labels: boolean;
};

export type VectorBasemap = {
  layer: L.Layer;
  setLook: (look: BasemapLook) => void;
};

type BasemapLayerInternals = {
  _map: L.Map | null;
  _glMap: (GlMap & { _actualCanvas: HTMLCanvasElement }) | null;
  _resizeContainer: () => void;
  _zoomEnd: () => void;
};

const BasemapLayer: typeof L.MaplibreGL = MaplibreGL.extend({
  _transitionEnd(this: BasemapLayerInternals) {
    L.Util.requestAnimFrame(() => {
      const map = this._map;
      const glMap = this._glMap;
      if (map === null || glMap === null) return;

      const zoom = map.getZoom();
      const center = map.getCenter();
      const offset = map.latLngToContainerPoint(map.getBounds().getNorthWest());

      this._resizeContainer();
      L.DomUtil.setTransform(glMap._actualCanvas, offset, 1);
      glMap.once("moveend", () => this._zoomEnd());
      glMap.jumpTo({ center, zoom: zoom - 1 });
    });
  },
});

function flatStyle(styles: BasemapStyles, { theme, overlay, labels }: BasemapLook): GlobeStyle {
  return { ...composeGlobeStyle(styles[theme], overlay, { labels }), projection: { type: "mercator" } };
}

export async function createVectorBasemap(look: BasemapLook): Promise<VectorBasemap> {
  const styles = await loadBasemapStyles();

  if (styles === null) {
    throw new Error("The VersaTiles basemap is unavailable");
  }

  const layer = new BasemapLayer({ style: flatStyle(styles, look) });

  layer.on("add", () => {
    const glMap = layer.getMaplibreMap();
    glMap.on("moveend", () => glMap.redraw());
  });

  return {
    layer,
    setLook: (next) => layer.getMaplibreMap()?.setStyle(flatStyle(styles, next)),
  };
}
