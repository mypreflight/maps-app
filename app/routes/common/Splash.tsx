import { MapsName } from "~/shared/ui/MapsName";
import { RunwayScene } from "~/shared/ui/RunwayScene";

export default function Splash() {
  return (
    <RunwayScene>
      <h1 className="absolute bottom-[10dvh] left-8 text-[1.75rem]/9 text-gray-700 motion-safe:animate-pulse md:left-12 md:text-4xl dark:text-white">
        <MapsName />
      </h1>
    </RunwayScene>
  );
}
