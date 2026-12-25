import { OpenMyPreflight } from "~/features/airport/components/Map/OpenMyPreflight";
import { ProjectionButton } from "~/features/airport/components/Map/ProjectionButton";
import { ROUND_BUTTON } from "~/features/airport/components/Map/roundButton";
import { ThemeButton } from "~/features/airport/components/Map/ThemeButton";
import type { MapProjection } from "~/features/airport/model/mapProjection.model";

type Props = {
  /** Null while there is nothing to switch. */
  projection: MapProjection | null;
  onProjectionChange: (projection: MapProjection) => void;
};

/** The buttons over a wide map. On a phone they sit on the sheet. */
export function MapActions({ projection, onProjectionChange }: Props) {
  return (
    <div className="absolute top-[calc(var(--safe-top)+1.25rem)] right-5 z-20 hidden gap-2.5 md:flex">
      {projection !== null && (
        <ProjectionButton projection={projection} onChange={onProjectionChange} className={ROUND_BUTTON} />
      )}
      <ThemeButton className={ROUND_BUTTON} />
      <OpenMyPreflight />
    </div>
  );
}
