import { LuArrowUpRight } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { SIGN_IN_URL } from "~/consts";

type Props = {
  className?: string;
};

/** The way to the app, with its name as the logo writes it. Someone already signed in goes straight there. */
export function SignInButton({ className }: Props) {
  return (
    <a
      href={SIGN_IN_URL}
      className={twMerge(
        "flex h-12 items-center gap-1.5 whitespace-nowrap rounded-full border border-gray-200 bg-white pr-4 pl-5 text-[0.9375rem] text-indigo-600 transition-[background-color,scale] active:scale-95 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 motion-reduce:transition-none dark:border-gray-700 dark:bg-gray-900 dark:text-indigo-400 dark:hover:bg-gray-800",
        className,
      )}
    >
      <span>
        Sign in to my<span className="font-bold">preflight</span>
      </span>
      <LuArrowUpRight aria-hidden className="size-4.5" />
    </a>
  );
}
