import { twMerge } from "tailwind-merge";
import pin from "~/assets/pin.svg";

type Props = {
  className?: string;
};

/** The pin with the name beside it. The indigo is the pin's alone, and everything scales with the font size. */
export function MapsLogo({ className }: Props) {
  return (
    <span
      className={twMerge(
        "inline-flex items-center gap-[0.45em] text-xl leading-none text-gray-700 dark:text-white",
        className,
      )}
    >
      <img src={pin} alt="" className="h-[1.6em] w-auto" />
      <span>
        my<span className="font-bold">preflight</span> <span className="text-gray-500 dark:text-gray-400">Maps</span>
      </span>
    </span>
  );
}
