import type { ReactNode } from "react";
import { LuChevronLeft, LuX } from "react-icons/lu";
import { Link } from "react-router";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { airportPlace } from "~/features/airport/model/mapper/airportText.mapper";

type Props = {
  airport: AirportMarker;
  notice: ReactNode;
  children: ReactNode;
};

export function AirportDetails({ airport, notice, children }: Props) {
  return (
    <div className="flex flex-col gap-2 overflow-y-auto px-4 pt-3 pb-2 md:gap-3.5 md:pb-4">
      <Link
        to="/"
        className="-ml-1 hidden min-h-7 items-center gap-1 self-start rounded text-sm font-medium text-indigo-600 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-500 md:inline-flex pointer-coarse:min-h-11 dark:text-indigo-400 dark:hover:text-indigo-300"
      >
        <LuChevronLeft aria-hidden className="size-4" />
        All airports
      </Link>
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="text-lg/6 font-semibold text-gray-900 dark:text-white">{airport.name}</h1>
          <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-1 text-sm text-gray-700 md:flex-col dark:text-gray-200">
            <p className="order-2 md:order-1">{airportPlace(airport)}</p>
            <p className="order-1 font-mono md:order-2">
              {airport.icaoCode} · {airport.iataCode}
            </p>
          </div>
        </div>
        <Link
          to="/"
          aria-label="Back to all airports"
          className="-mt-2 -mr-3 flex size-11 shrink-0 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-indigo-500 md:hidden dark:text-gray-300 dark:hover:bg-gray-800"
        >
          <LuX aria-hidden className="size-5" />
        </Link>
      </div>
      {notice !== null && (
        <p className="rounded-lg bg-gray-100 px-3 py-2.5 text-[13px]/[18px] text-gray-700 dark:bg-gray-800 dark:text-gray-200">
          {notice}
        </p>
      )}
      <div className="border-t border-gray-200 pt-1 md:pt-3.5 dark:border-gray-700">{children}</div>
    </div>
  );
}
