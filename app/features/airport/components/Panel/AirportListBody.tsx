import type { ReactNode } from "react";
import { AirportList } from "~/features/airport/components/Panel/AirportList";
import { LoadFailure } from "~/features/airport/components/Panel/LoadFailure";
import { LoadingLine } from "~/features/airport/components/Panel/LoadingLine";
import type { AirportMarker } from "~/features/airport/model/airport.model";

type Props = {
  airports: AirportMarker[] | null;
  query: string;
  hasFailed: boolean;
  onRetry: () => void;
};

function Note({ children }: { children: ReactNode }) {
  return <p className="px-2 pt-4 text-sm text-gray-700 dark:text-gray-200">{children}</p>;
}

export function AirportListBody({ airports, query, hasFailed, onRetry }: Props) {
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
    <Note>No airports here. Move the map, or search for one.</Note>
  ) : (
    <Note>No airport matches “{query.trim()}”. Try its ICAO or IATA code, or the city.</Note>
  );
}
