import { Spinner } from "flowbite-react";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
};

export function LoadingLine({ children }: Props) {
  return (
    <p role="status" className="flex items-center gap-2.5 text-sm text-gray-700 dark:text-gray-200">
      <Spinner aria-hidden size="sm" color="indigo" />
      {children}
    </p>
  );
}
