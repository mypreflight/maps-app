import logo from "~/assets/logo.svg";
import logoWhite from "~/assets/logo.white.svg";
import runways from "~/assets/splash-runways.svg";
import { Wordmark } from "~/shared/ui/Wordmark";

export default function Splash() {
  return (
    <div className="relative flex h-dvh w-full items-center justify-center overflow-hidden bg-gray-50 dark:bg-gray-950">
      <img src={runways} alt="" className="absolute inset-0 size-full object-cover" />
      <div className="relative text-center animate-pulse">
        <img src={logo} alt="" className="mx-auto mb-4 size-14 md:mb-8 md:size-24 dark:hidden" />
        <img src={logoWhite} alt="" className="hidden dark:block mx-auto mb-4 size-14 md:mb-8 md:size-24" />
        <h1 className="text-2xl text-indigo-500 dark:text-white md:text-4xl">
          <Wordmark /> <span className="text-gray-500 dark:text-gray-400">Maps</span>
        </h1>
      </div>
    </div>
  );
}
