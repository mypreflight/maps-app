import { useRef } from "react";
import { SITE_HEADING } from "~/consts";
import { StatusBarShade } from "~/features/airport/components/Map/StatusBarShade";
import { AirportDetails } from "~/features/airport/components/Panel/AirportDetails";
import { AirportList } from "~/features/airport/components/Panel/AirportList";
import { AirportPanel } from "~/features/airport/components/Panel/AirportPanel";
import { AirportSummary } from "~/features/airport/components/Panel/AirportSummary";
import { LoadingLine } from "~/features/airport/components/Panel/LoadingLine";
import { PanelHeader } from "~/features/airport/components/Panel/PanelHeader";
import type { AirportPageData } from "~/features/airport/model/airportPage.model";
import { airportContents } from "~/features/airport/model/mapper/airportHead.mapper";

type Props = {
  data: AirportPageData | null;
};

const ignore = () => undefined;

/** The page as it is built, before the map runs: the panel with what the airport has. Search engines read this. */
export function BuiltPage({ data }: Props) {
  const searchInput = useRef<HTMLInputElement>(null);
  const facts = data?.facts ?? null;
  const header = (
    <PanelHeader
      inputRef={searchInput}
      query=""
      onQueryChange={ignore}
      onQuerySubmit={ignore}
      onClear={ignore}
      isSearchOpen={false}
      onSearchOpenChange={ignore}
      hasResults={false}
      status={null}
    />
  );

  return (
    <main className="relative h-app w-full overflow-hidden bg-gray-100 dark:bg-gray-950">
      {facts === null && <h1 className="sr-only">{SITE_HEADING}</h1>}
      <AirportPanel
        header={header}
        summary={facts === null ? null : <AirportSummary airport={facts.airport} />}
        controls={null}
        hasSheet={facts !== null}
        hasResults={false}
        isExpanded={facts !== null}
        onExpandedChange={ignore}
        isSearchOpen={false}
      >
        {facts !== null && (
          <AirportDetails airport={facts.airport} notice={null}>
            <p className="pb-3 text-sm text-gray-700 first-letter:uppercase dark:text-gray-200">
              {airportContents(facts)}
            </p>
            <LoadingLine>Drawing the airport</LoadingLine>
          </AirportDetails>
        )}
      </AirportPanel>
      {facts === null && data !== null && (
        <nav aria-label="Every airport" className="sr-only">
          <AirportList airports={data.airports} />
        </nav>
      )}
      <StatusBarShade />
    </main>
  );
}
