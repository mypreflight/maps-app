import { LuArrowUpRight } from "react-icons/lu";
import { useLocation } from "react-router";
import { useAuth } from "~/app-state/useAuth";

/** Signs in through the app, with its name as the logo writes it. Someone signed in there only passes through. */
export function SignInButton() {
  const { signIn } = useAuth();
  const { pathname } = useLocation();

  return (
    <button
      type="button"
      onClick={() => signIn({ path: pathname, tab: "info" })}
      className="flex h-12 items-center gap-1.5 whitespace-nowrap rounded-full border border-gray-200 bg-white pr-4 pl-5 text-[0.9375rem] text-indigo-600 transition-[background-color,scale] active:scale-95 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 motion-reduce:transition-none dark:border-gray-700 dark:bg-gray-900 dark:text-indigo-400 dark:hover:bg-gray-800"
    >
      <span>
        Sign in to my<span className="font-bold">preflight</span>
      </span>
      <LuArrowUpRight aria-hidden className="size-4.5" />
    </button>
  );
}
