import { useId, useRef, useState } from "react";
import { AirportInfo } from "~/features/airport/components/Panel/AirportInfo";
import { AirportTabs } from "~/features/airport/components/Panel/AirportTabs";
import { LoadFailure } from "~/features/airport/components/Panel/LoadFailure";
import { SignInPanel } from "~/features/airport/components/Panel/SignInPanel";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { AirportTab } from "~/features/airport/model/airportTab.model";
import { useSmoothHeight } from "~/shared/hooks/useSmoothHeight";

type Props = {
  airport: AirportMarker;
  /** Something about its map that has to be known on every tab. */
  notice?: string | null;
  hasFailed?: boolean;
  onRetry?: () => void;
};

/** Everything about an airport but its name. Give it the airport's id as its key, so another airport opens on Info. */
export function AirportDetails({ airport, notice = null, hasFailed = false, onRetry }: Props) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<AirportTab>("info");
  useSmoothHeight(panel, tab);

  return (
    <>
      <AirportTabs id={id} current={tab} onChange={setTab} />
      <div ref={panel} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`} className="overflow-hidden">
        {tab === "info" ? <AirportInfo airport={airport} /> : <SignInPanel airportId={airport.id} tab={tab} />}
      </div>
      {hasFailed && onRetry !== undefined && (
        <div className="border-t border-gray-200 px-4 py-4 md:px-4.5 dark:border-gray-700">
          <LoadFailure message="The map didn’t load. Check your connection and try again." onRetry={onRetry} />
        </div>
      )}
      {notice !== null && (
        <p className="mx-4 mb-4 rounded-2xl bg-gray-100 px-3.5 py-2.5 text-[0.8125rem]/4.5 text-gray-700 md:mx-4.5 dark:bg-gray-800 dark:text-gray-200">
          {notice}
        </p>
      )}
    </>
  );
}
