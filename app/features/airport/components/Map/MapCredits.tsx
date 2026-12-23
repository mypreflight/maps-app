import { MapAttribution } from "~/shared/ui/Map/MapAttribution";

export function MapCredits() {
  return (
    <div className="absolute top-1.5 left-1 z-20 flex max-w-[calc(100vw-0.5rem)] items-center rounded bg-white/80 pl-1.5 text-2xs text-gray-600 md:top-auto md:right-1 md:bottom-1 md:left-auto md:text-xs dark:bg-gray-900/80 dark:text-gray-400">
      <span className="whitespace-nowrap">
        <span className="hidden md:inline">For flight simulation only</span>
        <span className="md:hidden">Simulation only</span>
        {" ·"}
      </span>
      <MapAttribution className="whitespace-nowrap bg-transparent px-1 text-[length:inherit] text-inherit dark:bg-transparent dark:text-inherit" />
    </div>
  );
}
