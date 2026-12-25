import { AUTHOR, PRIVACY_URL } from "~/consts";
import { MapAttribution } from "~/shared/ui/Map/MapAttribution";

const SOURCES =
  "whitespace-nowrap bg-transparent px-1 text-[length:inherit] text-inherit dark:bg-transparent dark:text-inherit";

function AuthorAndPrivacy() {
  return (
    <>
      <a href={AUTHOR.url} target="_blank" rel="author noopener" className="hover:underline">
        {AUTHOR.name}
      </a>
      {" · "}
      <a href={PRIVACY_URL} target="_blank" rel="noopener" className="hover:underline">
        Privacy
      </a>
    </>
  );
}

/** One line in the corner of a wide map. */
export function MapCredits() {
  return (
    <div className="absolute right-1 bottom-1 z-20 hidden items-center rounded bg-white/80 text-xs text-gray-600 md:flex dark:bg-gray-900/80 dark:text-gray-400">
      <div className="whitespace-nowrap pl-1.5">
        Made by <AuthorAndPrivacy /> ·
      </div>
      <div className="flex items-center pl-1">
        <span className="whitespace-nowrap">For flight simulation only ·</span>
        <MapAttribution className={SOURCES} />
      </div>
    </div>
  );
}

/** Straight on the map, in as few short lines as leave a phone room for a button beside them. */
export function PhoneMapCredits() {
  return (
    <div className="map-credits min-w-0 text-2xs text-gray-700 dark:text-gray-200">
      <MapAttribution className="inline bg-transparent p-0 text-[length:inherit] text-inherit dark:bg-transparent dark:text-inherit" />
      {" · "}
      <span className="whitespace-nowrap">
        Simulation only · By <AuthorAndPrivacy />
      </span>
    </div>
  );
}
