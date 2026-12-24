import type { ReactNode } from "react";
import { APP_URL } from "~/consts";

type Props = {
  status: ReactNode;
};

/** The folded sheet while no airport is open. A wide panel says the same under its search. */
export function ListSummary({ status }: Props) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 px-4 pb-2 md:hidden">
      <p role="status" className="min-w-0 text-sm text-gray-700 dark:text-gray-200">
        {status}
      </p>
      <a
        href={APP_URL}
        className="flex h-11 shrink-0 items-center rounded-full bg-gray-100 px-4 text-sm font-semibold text-gray-900 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 motion-reduce:transition-none dark:bg-gray-800 dark:text-white"
      >
        Open MyPreflight
      </a>
    </div>
  );
}
