import { LayerSwitches } from "~/features/airport/components/Panel/LayerSwitches";
import { LoadFailure } from "~/features/airport/components/Panel/LoadFailure";
import { LoadingLine } from "~/features/airport/components/Panel/LoadingLine";
import type { LayerCounts } from "~/features/airport/model/calculation/layerCounts.calculation";
import type { MapLayer } from "~/features/airport/model/mapLayer.model";

type Props = {
  counts: LayerCounts | null;
  hasFailed: boolean;
  layers: MapLayer[];
  onLayersChange: (layers: MapLayer[]) => void;
  onRetry: () => void;
};

export function AirportDetailsBody({ counts, hasFailed, layers, onLayersChange, onRetry }: Props) {
  if (hasFailed) {
    return (
      <div className="py-2 md:py-0">
        <LoadFailure message="The map didn’t load. Check your connection and try again." onRetry={onRetry} />
      </div>
    );
  }

  if (counts === null) {
    return (
      <div className="max-md:flex max-md:min-h-19 max-md:items-center">
        <LoadingLine>Drawing the airport</LoadingLine>
      </div>
    );
  }

  return <LayerSwitches counts={counts} layers={layers} onChange={onLayersChange} />;
}
