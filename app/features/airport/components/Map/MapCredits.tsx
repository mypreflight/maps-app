import { AUTHOR, PRIVACY_URL } from "~/consts";
import { MapAttribution } from "~/shared/ui/Map/MapAttribution";

const SOURCES = "inline bg-transparent p-0 text-[length:inherit] text-inherit dark:bg-transparent dark:text-inherit";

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

/** One line straight on a wide map. */
export function MapCredits() {
  return (
    <div className="map-credits absolute bottom-4 left-5 z-10 hidden text-xs text-gray-700 md:block dark:text-gray-200">
      <MapAttribution className={SOURCES} />
      {" · For flight simulation only · Made by "}
      <AuthorAndPrivacy />
    </div>
  );
}

/** Straight on the map, in as few short lines as leave a phone room for a button beside them. */
export function PhoneMapCredits() {
  return (
    <div className="map-credits min-w-0 text-2xs text-gray-700 dark:text-gray-200">
      <MapAttribution className={SOURCES} />
      {" · "}
      <span className="whitespace-nowrap">
        Simulation only · By <AuthorAndPrivacy />
      </span>
    </div>
  );
}
