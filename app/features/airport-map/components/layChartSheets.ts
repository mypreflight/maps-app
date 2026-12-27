import L from "leaflet";
import {
  APPROACH_LIGHTS_PANE,
  APRONS_PANE,
  BUILDINGS_PANE,
  CLOSED_TAXIWAYS_PANE,
  CONSTRUCTION_PANE,
  DEICING_PANE,
  DISUSED_PANE,
  ILS_PANE,
  JET_BRIDGES_PANE,
  ONEWAY_PANE,
  OUTLINE_EDGE_PANE,
  OUTLINE_PANE,
  SHOULDER_PANE,
  STAND_LINES_PANE,
  STOP_BARS_PANE,
  STOPWAYS_PANE,
  TAXIWAY_PAINT_PANE,
  TAXIWAYS_PANE,
} from "~/features/airport-map/components/chartPanes";
import {
  type AirportPane,
  RUNWAY_STATUS_PANE,
  RUNWAYS_PANE,
  TERMINALS_PANE,
} from "~/features/flight/components/Map/Element/airportPanes";

type ChartSheet = {
  pane: AirportPane;
  layers: string[];
};

type SheetPath = L.Path & {
  _path: SVGPathElement;
  addInteractiveTarget: (target: SVGPathElement) => void;
};

type SheetOptions = L.RendererOptions & {
  layers: string[];
};

type SheetRenderer = L.SVG & {
  options: SheetOptions;
  _rootGroup?: SVGGElement;
  _groups: Map<string, SVGGElement>;
  _initContainer: () => void;
};

type SheetRendererConstructor = new (options: SheetOptions) => L.SVG;

const BASE_PATHS = "overlayPane";

const GROUND_SHEET: ChartSheet = {
  pane: { name: "chart-ground-sheet", zIndex: 384 },
  layers: [
    OUTLINE_PANE.name,
    SHOULDER_PANE.name,
    APRONS_PANE.name,
    CONSTRUCTION_PANE.name,
    DISUSED_PANE.name,
    STOPWAYS_PANE.name,
    TAXIWAYS_PANE.name,
    CLOSED_TAXIWAYS_PANE.name,
    DEICING_PANE.name,
    BUILDINGS_PANE.name,
    BASE_PATHS,
    OUTLINE_EDGE_PANE.name,
    STAND_LINES_PANE.name,
    JET_BRIDGES_PANE.name,
    TERMINALS_PANE.name,
  ],
};

const RUNWAY_SHEET: ChartSheet = {
  pane: { name: "chart-runway-sheet", zIndex: 405 },
  layers: [
    RUNWAY_STATUS_PANE.name,
    ILS_PANE.name,
    RUNWAYS_PANE.name,
    TAXIWAY_PAINT_PANE.name,
    ONEWAY_PANE.name,
    APPROACH_LIGHTS_PANE.name,
  ],
};

const STOP_BAR_SHEET: ChartSheet = {
  pane: { name: "chart-stop-bar-sheet", zIndex: STOP_BARS_PANE.zIndex },
  layers: [STOP_BARS_PANE.name],
};

const SheetSvg = L.SVG.extend({
  _initContainer(this: SheetRenderer) {
    (L.SVG.prototype as SheetRenderer)._initContainer.call(this);
    this._groups = new Map(
      this.options.layers.map((layer) => {
        const group = L.SVG.create("g") as SVGGElement;
        group.setAttribute("class", `${layer}-layer`);
        this._rootGroup?.appendChild(group);
        return [layer, group];
      }),
    );
  },
  _addPath(this: SheetRenderer, layer: SheetPath) {
    if (this._rootGroup === undefined) this._initContainer();
    const group = this._groups.get(layer.options.pane ?? BASE_PATHS) ?? this._rootGroup;
    group?.appendChild(layer._path);
    layer.addInteractiveTarget(layer._path);
  },
}) as unknown as SheetRendererConstructor;

export function layChartSheets(map: L.Map, takesBasePaths: boolean): () => void {
  const { getRenderer } = map;
  const sheets = [GROUND_SHEET, RUNWAY_SHEET, STOP_BAR_SHEET].map(({ pane, layers }) => {
    const element = map.getPane(pane.name) ?? map.createPane(pane.name);
    element.style.zIndex = String(pane.zIndex);
    return { layers, svg: new SheetSvg({ pane: pane.name, layers }).addTo(map) };
  });

  map.getRenderer = (path) => {
    const pane = path.options.pane ?? BASE_PATHS;
    const sheet =
      pane === BASE_PATHS && !takesBasePaths ? undefined : sheets.find(({ layers }) => layers.includes(pane));
    return sheet?.svg ?? getRenderer.call(map, path);
  };

  return () => {
    map.getRenderer = getRenderer;
    for (const { svg } of sheets) svg.remove();
  };
}
