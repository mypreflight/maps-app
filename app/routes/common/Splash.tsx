import { RunwayScene } from "~/shared/ui/RunwayScene";

export default function Splash() {
  return (
    <RunwayScene>
      <h1 className="absolute bottom-[10dvh] left-8 text-[1.75rem]/9 text-gray-700 motion-safe:animate-pulse md:left-12 md:text-4xl dark:text-white">
        my<span className="font-bold">preflight</span> <span className="text-gray-500 dark:text-gray-400">Maps</span>
      </h1>
    </RunwayScene>
  );
}
