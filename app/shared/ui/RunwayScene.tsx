import type { ReactNode } from "react";
import runwayDark from "~/assets/splash-dark.svg";
import runwayLight from "~/assets/splash-light.svg";

type Props = {
  children: ReactNode;
};

/** The end of runway 33 at Warsaw Chopin, filling the window behind the splash and the pages with no map. */
export function RunwayScene({ children }: Props) {
  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#dfe5e4] dark:bg-[#0d121c]">
      <img src={runwayLight} alt="" className="absolute inset-0 size-full object-cover dark:hidden" />
      <img src={runwayDark} alt="" className="absolute inset-0 hidden size-full object-cover dark:block" />
      {children}
    </main>
  );
}
