import type { ReactNode } from "react";
import { MapsLogo } from "~/shared/ui/MapsLogo";
import { RunwayScene } from "~/shared/ui/RunwayScene";

type Props = {
  title: string;
  message: string;
  children: ReactNode;
};

/** A page without a map: what went wrong, on a card over the runway of the splash. */
export function MessagePage({ title, message, children }: Props) {
  return (
    <RunwayScene>
      <section className="absolute inset-x-2 bottom-[calc(var(--safe-bottom)+0.5rem)] flex flex-col items-start gap-3 rounded-xl border border-gray-200 bg-white p-5 md:inset-x-auto md:bottom-12 md:left-12 md:w-96 dark:border-gray-700 dark:bg-gray-900">
        <MapsLogo />
        <h1 className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">{title}</h1>
        <p className="text-sm text-gray-700 dark:text-gray-300">{message}</p>
        {children}
      </section>
    </RunwayScene>
  );
}
