import { LuChevronLeft, LuX } from "react-icons/lu";
import { Link } from "react-router";
import type { AirportMarker } from "~/features/airport/model/airport.model";
import { airportPlace } from "~/features/airport/model/mapper/airportText.mapper";

type Props = {
  airport: AirportMarker;
};

export function AirportSummary({ airport }: Props) {
  return (
    <div className="flex flex-col gap-2 px-4 pb-3 md:gap-3.5 md:pt-3 md:pb-0">
      <Link
        to="/"
        className="-ml-1 hidden min-h-7 items-center gap-1 self-start rounded text-sm text-indigo-600 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-500 md:inline-flex pointer-coarse:min-h-11 dark:text-indigo-400 dark:hover:text-indigo-300"
      >
        <LuChevronLeft aria-hidden className="size-4" />
        All airports
      </Link>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-[1.375rem]/7 font-bold text-gray-900 md:text-lg/6 md:font-semibold dark:text-white">
            {airport.name}
          </h1>
          <div className="mt-0.5 flex flex-wrap gap-x-2.5 text-[0.9375rem]/5 text-gray-500 md:flex-col md:gap-y-1 md:text-sm md:text-gray-700 dark:text-gray-400 md:dark:text-gray-200">
            <p className="order-2 md:order-1">{airportPlace(airport)}</p>
            <p className="order-1 font-mono font-medium max-md:text-gray-700 md:order-2 max-md:dark:text-gray-200">
              {airport.icaoCode} · {airport.iataCode}
            </p>
          </div>
        </div>
        <Link
          to="/"
          aria-label="Back to all airports"
          className="-mt-1.5 -mr-1.5 flex size-11 shrink-0 items-center justify-center rounded-full text-gray-600 transition-transform active:scale-90 focus-visible:outline-2 focus-visible:outline-indigo-500 motion-reduce:transition-none md:hidden dark:text-gray-300"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
            <LuX aria-hidden className="size-4.5 stroke-[2.4]" />
          </span>
        </Link>
      </div>
    </div>
  );
}
