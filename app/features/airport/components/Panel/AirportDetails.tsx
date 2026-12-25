import type { ReactNode } from "react";

type Props = {
  notice: ReactNode;
  children: ReactNode;
};

export function AirportDetails({ notice, children }: Props) {
  return (
    <div className="flex flex-col gap-2 px-4 pb-2 md:px-4.5 md:pb-4.5">
      {notice !== null && (
        <p className="rounded-2xl bg-gray-100 px-3.5 py-2.5 text-[13px]/[18px] text-gray-700 dark:bg-gray-800 dark:text-gray-200">
          {notice}
        </p>
      )}
      {children}
    </div>
  );
}
