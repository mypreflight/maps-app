import type { ReportedClosure } from "~/features/airport/model/closure.model";
import type { Taxiway } from "~/features/airport-map/model/taxiway.model";

export type ClosedGround = {
  runwayIds: string[];
  /** The closed taxiways and stretches, and everything still open around them. */
  closedTaxiways: Taxiway[];
  openTaxiways: Taxiway[];
  /** What the map can't draw as closed: a part, some traffic only, unclear hours, or a name it doesn't have. */
  undrawn: ReportedClosure[];
};
