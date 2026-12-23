export type GroundPosition = [longitude: number, latitude: number];

export enum GroundSection {
  Taxiways = "taxiways",
  HoldingPoints = "holdingPoints",
  StandLines = "standLines",
  Aprons = "aprons",
  Buildings = "buildings",
  JetBridges = "jetBridges",
  ControlTowers = "controlTowers",
  ApproachLights = "approachLights",
  Papis = "papis",
  Windsocks = "windsocks",
  Stopways = "stopways",
  Navaids = "navaids",
  Construction = "construction",
}

export type HoldingPointType = "runway" | "ils" | "intermediate";
export type BuildingType = "hangar" | "cargo" | "fire-station" | "terminal" | "other";
export type NavaidType = "localizer" | "glideslope" | "vor" | "vor-dme" | "vortac";
export type ConstructionType = "area" | "building" | "taxiway";

type GroundElement = { id: string };
type GroundPoint = GroundElement & { position: GroundPosition };
type GroundLine = GroundElement & { path: GroundPosition[] };
type GroundArea = GroundElement & { outlines: GroundPosition[][] };

export type GroundTaxiway = GroundLine & {
  name: string | null;
  inUse: boolean;
  oneWay: boolean;
  maxWingspan: number | null;
  color: string | null;
};
export type GroundHoldingPoint = GroundPoint & {
  type: HoldingPointType;
  name: string | null;
  taxiway: string | null;
  bearing: number;
};
export type GroundStandLine = GroundLine & { name: string | null };
export type GroundApron = GroundArea & { name: string | null; isDeicingPad: boolean };
export type GroundBuilding = GroundArea & { name: string | null; type: BuildingType };
export type GroundJetBridge = GroundLine & { isMovable: boolean };
export type GroundControlTower = GroundPoint & { name: string | null };
export type GroundApproachLight = GroundPoint & { color: "white" | "red" };
export type GroundPapi = GroundPoint & { runway: string };
export type GroundStopway = GroundLine & { runway: string | null; width: number };
export type GroundNavaid = GroundPoint & {
  type: NavaidType;
  name: string | null;
  code: string | null;
  frequency: string | null;
  runway: string | null;
};
export type GroundConstruction = GroundElement & {
  type: ConstructionType;
  name: string | null;
  paths: GroundPosition[][];
};

export type GroundDetail = {
  taxiways: GroundTaxiway[];
  holdingPoints: GroundHoldingPoint[];
  standLines: GroundStandLine[];
  aprons: GroundApron[];
  buildings: GroundBuilding[];
  jetBridges: GroundJetBridge[];
  controlTowers: GroundControlTower[];
  approachLights: GroundApproachLight[];
  papis: GroundPapi[];
  windsocks: GroundPoint[];
  stopways: GroundStopway[];
  navaids: GroundNavaid[];
  construction: GroundConstruction[];
};

export enum GroundCorrectionStatus {
  Current = "current",
  Changed = "changed",
  Gone = "gone",
}

export type GroundCorrectionAuthor = { id: string; name: string };

export type GroundCorrection = {
  id: string;
  section: GroundSection;
  elementId: string;
  lines: GroundPosition[][];
  status: GroundCorrectionStatus;
  correctedAt: string;
  correctedBy: GroundCorrectionAuthor | null;
};

export const NO_GROUND_DETAIL: GroundDetail = {
  taxiways: [],
  holdingPoints: [],
  standLines: [],
  aprons: [],
  buildings: [],
  jetBridges: [],
  controlTowers: [],
  approachLights: [],
  papis: [],
  windsocks: [],
  stopways: [],
  navaids: [],
  construction: [],
};
