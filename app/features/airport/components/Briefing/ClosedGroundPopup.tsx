import type { LatLngTuple } from "leaflet";
import { Popup } from "react-leaflet";
import { ClosurePopupCard } from "~/features/airport/components/Briefing/ClosurePopupCard";
import { closuresOf } from "~/features/airport/model/calculation/groundClosures.calculation";
import { ClosureFacility, type ReportedClosure } from "~/features/airport/model/closure.model";

export type PickedGround = {
  kind: ClosureFacility.Runway | ClosureFacility.Taxiway;
  id: string;
  name: string;
  position: LatLngTuple;
  pickedAt: number;
};

type Props = {
  picked: PickedGround | null;
  closures: ReportedClosure[];
  onClose: (picked: PickedGround) => void;
};

const POPUP_WIDTH = 300;

/** What closes the red ground just clicked, on a map with no other popups and no ATIS or NOTAM beside it. */
export function ClosedGroundPopup({ picked, closures, onClose }: Props) {
  const own = picked === null ? [] : closuresOf(closures, picked.kind, picked.name);

  return picked === null || own.length === 0 ? null : (
    <Popup
      key={picked.pickedAt}
      position={picked.position}
      className="map-stand-popup"
      closeButton={false}
      offset={[0, -6]}
      minWidth={POPUP_WIDTH}
      maxWidth={POPUP_WIDTH}
      eventHandlers={{ remove: () => onClose(picked) }}
    >
      <ClosurePopupCard
        kind={picked.kind === ClosureFacility.Runway ? "Runway" : "Taxiway"}
        name={picked.name}
        closures={own}
        onClose={() => onClose(picked)}
      />
    </Popup>
  );
}
