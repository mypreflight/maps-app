import { useRef } from "react";
import { SITE_HEADING } from "~/consts";
import { StatusBarShade } from "~/features/airport/components/Map/StatusBarShade";
import { AirportDetails } from "~/features/airport/components/Panel/AirportDetails";
import { AirportListBody } from "~/features/airport/components/Panel/AirportListBody";
import { AirportPanel } from "~/features/airport/components/Panel/AirportPanel";
import { AirportSummary } from "~/features/airport/components/Panel/AirportSummary";
import { ListSummary } from "~/features/airport/components/Panel/ListSummary";
import { LoadingLine } from "~/features/airport/components/Panel/LoadingLine";
import { PanelHeader } from "~/features/airport/components/Panel/PanelHeader";
import type { AirportPageData } from "~/features/airport/model/airportPage.model";
import { airportContents } from "~/features/airport/model/mapper/airportHead.mapper";
import { countAirports } from "~/features/airport/model/mapper/airportText.mapper";

type Props = {
  data: AirportPageData | null;
};

const ignore = () => undefined;

/** The page as it is built, before the map runs: the panel with what the airport has. Search engines read this. */
export function BuiltPage({ data }: Props) {
  const searchInput = useRef<HTMLInputElement>(null);
  const facts = data?.facts ?? null;
  const airports = data === null || data.airports.length === 0 ? null : data.airports;
  const count = airports === null ? null : countAirports(airports.length);
  const header = (
    <PanelHeader
      inputRef={searchInput}
      query=""
      onQueryChange={ignore}
      onQuerySubmit={ignore}
      onClear={ignore}
      isSearchOpen={false}
      onSearchOpenChange={ignore}
      status={count}
    />
  );

  return (
    <main className="relative h-app w-full overflow-hidden bg-gray-100 dark:bg-gray-950">
      {facts === null && <h1 className="sr-only">{SITE_HEADING}</h1>}
      <AirportPanel
        header={header}
        summary={facts === null ? null : <AirportSummary airport={facts.airport} />}
        controls={null}
        fillsHeight={facts === null}
        hasSheet={facts !== null}
        isExpanded={facts !== null}
        onExpandedChange={ignore}
        isSearchOpen={false}
      >
        {facts === null ? (
          <div className="px-3 pb-6 md:px-2 md:pb-3">
            <ListSummary status={count ?? "Airports"} />
            <AirportListBody
              airports={airports}
              known={airports ?? []}
              query=""
              hasFailed={false}
              onRetry={ignore}
              onClear={ignore}
            />
          </div>
        ) : (
          <AirportDetails notice={null}>
            <p className="pb-3 text-sm text-gray-700 first-letter:uppercase dark:text-gray-200">
              {airportContents(facts)}
            </p>
            <LoadingLine>Drawing the airport</LoadingLine>
          </AirportDetails>
        )}
      </AirportPanel>
      <StatusBarShade />
    </main>
  );
}
