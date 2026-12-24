import { MapAttribution } from "~/shared/ui/Map/MapAttribution";

export function EmbedCredits() {
  return (
    <div className="absolute top-1 left-1 z-20 flex flex-col rounded bg-white/80 px-1.5 py-0.5 text-2xs text-gray-600 sm:top-auto sm:right-1 sm:bottom-1 sm:left-auto sm:flex-row sm:text-xs dark:bg-gray-900/80 dark:text-gray-400">
      <span className="whitespace-nowrap">
        For flight simulation only<span className="hidden sm:inline">&nbsp;·&nbsp;</span>
      </span>
      <MapAttribution className="whitespace-nowrap bg-transparent p-0 text-[length:inherit] text-inherit dark:bg-transparent dark:text-inherit" />
    </div>
  );
}
