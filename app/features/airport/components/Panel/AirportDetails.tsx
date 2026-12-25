import type { ReactNode } from "react";
import { AirportSignificance } from "~/features/airport/components/Panel/AirportSignificance";
import type { AirportMarker } from "~/features/airport/model/airport.model";

type Props = {
  /** Null while an address is looked up. */
  airport: AirportMarker | null;
  notice: ReactNode;
  children: ReactNode;
};

export function AirportDetails({ airport, notice, children }: Props) {
  return (
    <div className="flex flex-col gap-2 px-4 pb-2 md:px-4.5 md:pb-4.5">
      {airport !== null && <AirportSignificance airport={airport} />}
      {notice !== null && (
        <p className="rounded-2xl bg-gray-100 px-3.5 py-2.5 text-[13px]/[18px] text-gray-700 dark:bg-gray-800 dark:text-gray-200">
          {notice}
        </p>
      )}
      {children}
    </div>
  );
}
