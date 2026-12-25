import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
};

/** The rows of one group. On a phone they share a rounded card. */
export function AirportRows({ children }: Props) {
  return (
    <ul className="max-md:overflow-hidden max-md:rounded-2xl max-md:bg-white max-md:dark:bg-gray-900">{children}</ul>
  );
}
