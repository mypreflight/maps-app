import L from "leaflet";

const DRAWN_MARGIN = 1;
const DRAWN_MARGIN_WHILE_DRAGGING = 0.5;
const REDRAW_MARGIN = 0.1;

export type DrawingMap = L.Map & {
  options: L.MapOptions & { drawsWhileDragging?: boolean };
};

type PathRenderer = {
  _map: DrawingMap;
  _bounds?: L.Bounds;
  _zoom?: number;
  _drawnSize?: L.Point;
  options: L.RendererOptions;
  _update: () => void;
};

type RendererEvents = Record<string, () => void>;

const drawSvg = L.SVG.prototype as unknown as { _update: () => void; getEvents: () => RendererEvents };
const updateSvg = drawSvg._update;
const svgEvents = drawSvg.getEvents;

function hasRoomToMove({ _map: map, _bounds: drawn, _zoom, _drawnSize }: PathRenderer): boolean {
  const size = map.getSize();
  if (drawn === undefined || _zoom !== map.getZoom() || _drawnSize === undefined || !size.equals(_drawnSize)) {
    return false;
  }
  const margin = size.multiplyBy(REDRAW_MARGIN);
  const topLeft = map.containerPointToLayerPoint([0, 0]);
  return drawn.contains(L.bounds(topLeft.subtract(margin), topLeft.add(size).add(margin)));
}

L.SVG.mergeOptions({ padding: DRAWN_MARGIN });
L.SVG.include({
  _update(this: PathRenderer) {
    this.options.padding = this._map.options.drawsWhileDragging ? DRAWN_MARGIN_WHILE_DRAGGING : DRAWN_MARGIN;
    updateSvg.call(this);
    this._drawnSize = this._map.getSize().clone();
  },
  getEvents(this: PathRenderer) {
    return {
      ...svgEvents.call(this),
      move: () => {
        if (this._map.options.drawsWhileDragging && this._zoom === this._map.getZoom() && !hasRoomToMove(this)) {
          this._update();
        }
      },
      moveend: () => {
        if (!this._map.options.drawsWhileDragging || !hasRoomToMove(this)) this._update();
      },
    };
  },
});
