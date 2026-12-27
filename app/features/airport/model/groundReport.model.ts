import type { RunwaysInUse } from "~/features/airport/model/atis.model";
import type { ReportedClosure } from "~/features/airport/model/closure.model";
import type { ClosedGround } from "~/features/airport-map/model/closedGround.model";

/** What the ATIS and the NOTAMs say about the ground, for the map to colour. */
export type GroundReport = {
  closed: ClosedGround;
  closures: ReportedClosure[];
  runwaysInUse: RunwaysInUse;
  hasAtis: boolean;
};
