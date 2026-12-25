import { OpenMyPreflight } from "~/features/airport/components/Map/OpenMyPreflight";
import { ROUND_BUTTON } from "~/features/airport/components/Map/roundButton";
import { ThemeButton } from "~/features/airport/components/Map/ThemeButton";

/** The buttons over a wide map. On a phone they sit on the sheet. */
export function MapActions() {
  return (
    <div className="absolute top-[calc(var(--safe-top)+1.25rem)] right-5 z-20 hidden gap-2.5 md:flex">
      <ThemeButton className={ROUND_BUTTON} />
      <OpenMyPreflight />
    </div>
  );
}
