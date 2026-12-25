import { LuGlobe, LuMap } from "react-icons/lu";
import { MapProjection } from "~/features/airport/model/mapProjection.model";
import { IconSwap } from "~/shared/ui/Display/IconSwap";

type Props = {
  projection: MapProjection;
  onChange: (projection: MapProjection) => void;
  className: string;
};

/** Shows what a press brings, as the theme button does. */
export function ProjectionButton({ projection, onChange, className }: Props) {
  const isGlobe = projection === MapProjection.Globe;
  const label = isGlobe ? "Show a flat map" : "Show the globe";

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => onChange(isGlobe ? MapProjection.Flat : MapProjection.Globe)}
      className={className}
    >
      <IconSwap
        current={isGlobe ? "flat" : "globe"}
        icons={{ flat: <LuMap className="size-5" />, globe: <LuGlobe className="size-5" /> }}
      />
    </button>
  );
}
