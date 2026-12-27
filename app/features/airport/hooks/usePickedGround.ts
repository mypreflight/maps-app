import type { LatLng, LatLngTuple } from "leaflet";
import { useState } from "react";
import type { PickedGround } from "~/features/airport/components/Briefing/ClosedGroundPopup";
import { closedEnd } from "~/features/airport/model/calculation/groundClosures.calculation";
import { ClosureFacility, type ReportedClosure } from "~/features/airport/model/closure.model";
import type { Runway } from "~/features/runway";

type GroundPicking = {
  picked: PickedGround | null;
  runwayId: string | null;
  taxiway: string | null;
  pickRunway: (ends: Runway[], position: LatLng) => void;
  pickTaxiway: (ref: string, position: LatLngTuple) => void;
  drop: (picked: PickedGround) => void;
};

/** The runway or taxiway clicked on a map, one at a time. */
export function usePickedGround(closures: ReportedClosure[]): GroundPicking {
  const [picked, setPicked] = useState<PickedGround | null>(null);

  return {
    picked,
    runwayId: picked?.kind === ClosureFacility.Runway ? picked.id : null,
    taxiway: picked?.kind === ClosureFacility.Taxiway ? picked.id : null,
    pickRunway: (ends, position) => {
      const runway = closedEnd(closures, ends, position);
      if (runway === null) {
        return;
      }
      setPicked({
        kind: ClosureFacility.Runway,
        id: runway.id,
        name: runway.designator,
        position: [position.lat, position.lng],
        pickedAt: Date.now(),
      });
    },
    pickTaxiway: (ref, position) =>
      setPicked((current) =>
        current?.kind === ClosureFacility.Taxiway && current.id === ref
          ? null
          : { kind: ClosureFacility.Taxiway, id: ref, name: ref, position, pickedAt: Date.now() },
      ),
    drop: ({ pickedAt }) => setPicked((current) => (current?.pickedAt === pickedAt ? null : current)),
  };
}
