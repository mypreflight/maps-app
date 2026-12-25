import { LuArrowUpRight } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { APP_URL } from "~/consts";

type Props = {
  className?: string;
};

export function OpenMyPreflight({ className }: Props) {
  return (
    <a
      href={APP_URL}
      className={twMerge(
        "flex h-12 items-center gap-1.5 whitespace-nowrap rounded-full border border-gray-200 bg-white pr-4 pl-5 text-[0.9375rem] font-semibold text-indigo-600 transition-[background-color,scale] active:scale-95 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 motion-reduce:transition-none dark:border-gray-700 dark:bg-gray-900 dark:text-indigo-400 dark:hover:bg-gray-800",
        className,
      )}
    >
      Open MyPreflight
      <LuArrowUpRight aria-hidden className="size-4.5" />
    </a>
  );
}
