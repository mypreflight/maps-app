import { SITE_HEADING } from "~/consts";
import { AirportDetails } from "~/features/airport/components/Panel/AirportDetails";
import { AirportListBody } from "~/features/airport/components/Panel/AirportListBody";
import { AirportPanel } from "~/features/airport/components/Panel/AirportPanel";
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
  const facts = data?.facts ?? null;
  const airports = data === null || data.airports.length === 0 ? null : data.airports;
  const header = (
    <PanelHeader
      query=""
      onQueryChange={ignore}
      onQuerySubmit={ignore}
      isExpanded={false}
      onExpandedChange={ignore}
      status={airports === null ? null : countAirports(airports.length)}
    />
  );

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-gray-100 dark:bg-gray-950">
      {facts === null && <h1 className="sr-only">{SITE_HEADING}</h1>}
      <AirportPanel fillsHeight={facts === null}>
        {facts === null ? header : <div className="hidden md:block">{header}</div>}
        {facts === null ? (
          <div className="hidden min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-3 md:block">
            <AirportListBody airports={airports} query="" hasFailed={false} onRetry={ignore} />
          </div>
        ) : (
          <AirportDetails airport={facts.airport} notice={null}>
            <p className="pb-3 text-sm text-gray-700 first-letter:uppercase dark:text-gray-200">
              {airportContents(facts)}
            </p>
            <LoadingLine>Drawing the airport</LoadingLine>
          </AirportDetails>
        )}
      </AirportPanel>
    </main>
  );
}
