import runwayDark from "~/assets/splash-dark.svg";
import runwayLight from "~/assets/splash-light.svg";
import { Wordmark } from "~/shared/ui/Wordmark";

export default function Splash() {
  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#dfe5e4] dark:bg-[#0d121c]">
      <img src={runwayLight} alt="" className="absolute inset-0 size-full object-cover dark:hidden" />
      <img src={runwayDark} alt="" className="absolute inset-0 hidden size-full object-cover dark:block" />
      <h1 className="absolute bottom-[10dvh] left-8 text-[1.75rem]/9 text-gray-700 motion-safe:animate-pulse md:left-12 md:text-4xl dark:text-white">
        <Wordmark /> <span className="text-gray-500 dark:text-gray-400">Maps</span>
      </h1>
    </div>
  );
}
