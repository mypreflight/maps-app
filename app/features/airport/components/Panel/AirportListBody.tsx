import { AirportList } from "~/features/airport/components/Panel/AirportList";
import { AirportNotFound } from "~/features/airport/components/Panel/AirportNotFound";
import { LoadFailure } from "~/features/airport/components/Panel/LoadFailure";
import { LoadingLine } from "~/features/airport/components/Panel/LoadingLine";
import type { AirportMarker } from "~/features/airport/model/airport.model";

type Props = {
  /** The airports to list, or null while they load. */
  airports: AirportMarker[] | null;
  /** Every airport on the map, to look for what a search that found nothing meant. */
  known: AirportMarker[];
  query: string;
  hasFailed: boolean;
  onRetry: () => void;
  onClear: () => void;
};

export function AirportListBody({ airports, known, query, hasFailed, onRetry, onClear }: Props) {
  if (hasFailed) {
    return (
      <div className="px-2 pt-4">
        <LoadFailure message="The airports didn’t load. Check your connection and try again." onRetry={onRetry} />
      </div>
    );
  }

  if (airports === null) {
    return (
      <div className="px-2 pt-4">
        <LoadingLine>Loading the airports</LoadingLine>
      </div>
    );
  }

  if (airports.length > 0) return <AirportList airports={airports} />;

  return query.trim() === "" ? (
    <p className="px-2 pt-4 text-sm text-gray-700 dark:text-gray-200">
      No airports here. Move the map, or search for one.
    </p>
  ) : (
    <AirportNotFound query={query} airports={known} onClear={onClear} />
  );
}
