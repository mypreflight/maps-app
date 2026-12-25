import type { ReactNode } from "react";
import { LuArrowUpRight } from "react-icons/lu";
import { APP_URL } from "~/consts";

type Props = {
  status: ReactNode;
};

/** What a phone's search opens with, before anything is typed. A wide screen has both of these outside the list. */
export function ListSummary({ status }: Props) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3 pt-2 pl-4 md:hidden">
      <p className="min-w-0 text-sm text-gray-600 dark:text-gray-400 [&>b]:block [&>b]:whitespace-nowrap [&>b]:text-base/6 min-[23rem]:[&>b]:text-lg/6">
        {status}
      </p>
      <a
        href={APP_URL}
        className="flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white pr-3 pl-4 text-[0.9375rem] font-semibold text-indigo-600 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 motion-reduce:transition-none dark:bg-gray-900 dark:text-indigo-400"
      >
        Open MyPreflight
        <LuArrowUpRight aria-hidden className="size-4.5" />
      </a>
    </div>
  );
}
