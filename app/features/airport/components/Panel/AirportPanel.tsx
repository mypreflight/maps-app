import type { ReactNode } from "react";
import { twMerge } from "tailwind-merge";

type Props = {
  fillsHeight: boolean;
  children: ReactNode;
};

export function AirportPanel({ fillsHeight, children }: Props) {
  return (
    <aside
      aria-label="Airports"
      className={twMerge(
        "absolute inset-x-2 bottom-2 z-20 flex max-h-[72dvh] flex-col overflow-hidden rounded-xl border border-gray-200 bg-white md:inset-x-auto md:top-4 md:bottom-auto md:left-4 md:max-h-[calc(100dvh-2rem)] md:w-[344px] dark:border-gray-700 dark:bg-gray-900",
        fillsHeight && "md:bottom-4",
      )}
    >
      {children}
    </aside>
  );
}
