import { type ReactNode, useId, useRef } from "react";
import { AirportInfo } from "~/features/airport/components/Panel/AirportInfo";
import { AirportTabs } from "~/features/airport/components/Panel/AirportTabs";
import { LoadFailure } from "~/features/airport/components/Panel/LoadFailure";
import { SignInPanel } from "~/features/airport/components/Panel/SignInPanel";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import type { AirportTab, SignedInTab } from "~/features/airport/model/airportTab.model";
import { useSmoothHeight } from "~/shared/hooks/useSmoothHeight";

type Props = {
  airport: AirportMarker;
  tab: AirportTab;
  onTabChange: (tab: AirportTab) => void;
  /** What the tabs for signed-in users hold, or null for a visitor. */
  reports?: Record<SignedInTab, ReactNode> | null;
  /** What is closed but not red on the map, which has to be known on every tab. */
  closures?: ReactNode;
  /** Something about its map that has to be known on every tab. */
  notice?: string | null;
  hasFailed?: boolean;
  onRetry?: () => void;
};

/** Everything about an airport but its name. */
export function AirportDetails({
  airport,
  tab,
  onTabChange,
  reports = null,
  closures = null,
  notice = null,
  hasFailed = false,
  onRetry,
}: Props) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  useSmoothHeight(panel, tab);

  return (
    <>
      <AirportTabs id={id} current={tab} onChange={onTabChange} />
      {closures}
      <div ref={panel} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`} className="overflow-hidden">
        {tab === "info" ? <AirportInfo airport={airport} /> : (reports?.[tab] ?? <SignInPanel tab={tab} />)}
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
