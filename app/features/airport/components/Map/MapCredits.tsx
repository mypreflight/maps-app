import { AUTHOR, PRIVACY_URL } from "~/consts";
import { MapAttribution } from "~/shared/ui/Map/MapAttribution";

const CARD = "rounded bg-white/80 dark:bg-gray-900/80";

export function MapCredits() {
  return (
    <div className="absolute top-1.5 left-1 z-20 flex max-w-[calc(100vw-0.5rem)] flex-col items-start text-2xs text-gray-600 md:top-auto md:right-1 md:bottom-1 md:left-auto md:flex-row md:items-center md:rounded md:bg-white/80 md:text-xs dark:text-gray-400 md:dark:bg-gray-900/80">
      <div
        className={`${CARD} order-2 whitespace-nowrap px-1.5 md:order-1 md:bg-transparent md:pr-0 md:dark:bg-transparent`}
      >
        <span className="hidden md:inline">Made by</span>
        <span className="md:hidden">By</span>{" "}
        <a href={AUTHOR.url} target="_blank" rel="author noopener" className="font-medium hover:underline">
          {AUTHOR.name}
        </a>
        {" · "}
        <a href={PRIVACY_URL} target="_blank" rel="noopener" className="hover:underline">
          Privacy
        </a>
        <span className="hidden md:inline"> ·</span>
      </div>
      <div
        className={`${CARD} order-1 flex items-center pl-1.5 md:order-2 md:bg-transparent md:pl-1 md:dark:bg-transparent`}
      >
        <span className="whitespace-nowrap">
          <span className="hidden md:inline">For flight simulation only</span>
          <span className="md:hidden">Simulation only</span>
          {" ·"}
        </span>
        <MapAttribution className="whitespace-nowrap bg-transparent px-1 text-[length:inherit] text-inherit dark:bg-transparent dark:text-inherit" />
      </div>
    </div>
  );
}
