import type { ReactNode } from "react";

type Props = {
  notice: ReactNode;
  children: ReactNode;
};

export function AirportDetails({ notice, children }: Props) {
  return (
    <div className="flex flex-col gap-2 px-4 pb-2 md:gap-3.5 md:pt-3.5 md:pb-4">
      {notice !== null && (
        <p className="rounded-2xl bg-gray-100 px-3.5 py-2.5 text-[13px]/[18px] text-gray-700 md:rounded-lg md:px-3 dark:bg-gray-800 dark:text-gray-200">
          {notice}
        </p>
      )}
      <div className="border-gray-200 md:border-t md:pt-3.5 dark:border-gray-700">{children}</div>
    </div>
  );
}
