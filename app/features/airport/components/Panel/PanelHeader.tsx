import { TextInput } from "flowbite-react";
import type { FormEvent, RefObject } from "react";
import { LuSearch, LuX } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { useAuth } from "~/app-state/useAuth";
import pin from "~/assets/pin.svg";
import { AccountMenu } from "~/features/airport/components/Map/AccountMenu";
import { SignInButton } from "~/features/airport/components/Map/SignInButton";
import { IconSwap } from "~/shared/ui/Display/IconSwap";

type Props = {
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (query: string) => void;
  onQuerySubmit: () => void;
  isSearchOpen: boolean;
  onSearchOpenChange: (isOpen: boolean) => void;
  onClear: () => void;
  /** Whether results hang from the capsule on a wide screen, as one card with it. */
  hasResults: boolean;
  /** How many airports the search found, for a screen reader. */
  status: string | null;
};

const BAR =
  "pointer-events-none max-md:absolute max-md:inset-x-0 max-md:top-0 max-md:z-30 max-md:px-3 max-md:pt-[calc(var(--safe-top)+0.375rem)]";
/** A capsule with the pin in it. On a phone `search-ground` grows from it. */
const FIELD =
  "[&_input]:h-13 [&_input]:rounded-[1.625rem] [&_input]:border-gray-200 [&_input]:bg-white [&_input]:ps-13 [&_input]:pe-12 [&_input]:text-[1.0625rem] [&_input]:focus:border-gray-200 [&_input]:focus:ring-0 md:[&_input]:text-base md:[&_input]:focus:border-gray-400 [&_input]:dark:border-gray-700 [&_input]:dark:bg-gray-900 [&_input]:dark:focus:border-gray-700 md:[&_input]:dark:focus:border-gray-500";
const FIELD_AT_REST = "[&_input]:cursor-pointer [&_input]:placeholder-transparent";
/** On a phone the account stands at its end, after the button that clears it. */
const FIELD_WITH_ACCOUNT = "max-md:[&_input]:pe-13";
const TYPED_FIELD_WITH_ACCOUNT = "max-md:[&_input]:pe-23";
const FIELD_OVER_RESULTS =
  "md:[&_input]:rounded-b-none md:[&_input]:border-b-transparent md:[&_input]:focus:border-gray-200 md:[&_input]:focus:border-b-transparent md:[&_input]:dark:border-b-transparent md:[&_input]:dark:focus:border-gray-700 md:[&_input]:dark:focus:border-b-transparent";

export function PanelHeader({
  inputRef,
  query,
  onQueryChange,
  onQuerySubmit,
  onClear,
  isSearchOpen,
  onSearchOpenChange,
  hasResults,
  status,
}: Props) {
  const { user, signOut } = useAuth();

  const cancel = () => {
    onQueryChange("");
    onSearchOpenChange(false);
    inputRef.current?.blur();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onQuerySubmit();
    inputRef.current?.blur();
  };

  return (
    <div className={BAR}>
      <search className="pointer-events-auto flex items-center">
        <form onSubmit={submit} className="relative min-w-0 flex-1">
          <label htmlFor="airport-search" className="sr-only">
            Search airports
          </label>
          <TextInput
            ref={inputRef}
            id="airport-search"
            type="text"
            enterKeyHint="search"
            className={twMerge(
              FIELD,
              user !== null && (query === "" ? FIELD_WITH_ACCOUNT : TYPED_FIELD_WITH_ACCOUNT),
              !isSearchOpen && query === "" && FIELD_AT_REST,
              hasResults && FIELD_OVER_RESULTS,
            )}
            value={query}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Airport, city or code"
            onChange={(event) => onQueryChange(event.target.value)}
            onFocus={() => onSearchOpenChange(true)}
            onClick={() => onSearchOpenChange(true)}
          />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-3 flex w-7 items-center justify-center text-gray-600 dark:text-gray-400"
          >
            <IconSwap
              current={isSearchOpen ? "search" : "pin"}
              icons={{
                pin: <img src={pin} alt="" className="h-6.5 w-auto" />,
                search: <LuSearch className="size-5.5" />,
              }}
            />
          </span>
          {!isSearchOpen && query === "" && (
            <span
              aria-hidden
              className={twMerge(
                "pointer-events-none absolute inset-y-0 right-4 left-13 flex items-center justify-between gap-2 text-[1.0625rem] text-gray-600 md:text-base dark:text-gray-400",
                user !== null && "max-md:right-13",
              )}
            >
              <span className="truncate">Search MyPreflight Maps</span>
              <LuSearch className={twMerge("size-5.5 shrink-0", user !== null && "max-md:hidden")} />
            </span>
          )}
          {query !== "" && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={onClear}
              className={twMerge(
                "absolute inset-y-0 right-1 my-auto flex size-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-indigo-500",
                user !== null && "max-md:right-12",
              )}
            >
              <span className="flex size-5 items-center justify-center rounded-full bg-gray-500 text-white dark:bg-gray-400 dark:text-gray-900">
                <LuX aria-hidden className="size-3 stroke-3" />
              </span>
            </button>
          )}
          {user !== null && (
            <div className="absolute top-1 right-1 md:hidden">
              <AccountMenu name={user.name} email={user.email} onSignOut={signOut} isInSearch />
            </div>
          )}
        </form>
        <button
          type="button"
          onClick={cancel}
          className={twMerge(
            "invisible h-11 max-w-0 shrink-0 overflow-hidden rounded-lg text-[1.0625rem] text-indigo-600 opacity-0 transition-[max-width,margin,padding,opacity,visibility] duration-300 ease-out active:opacity-50 focus-visible:outline-2 focus-visible:outline-indigo-500 motion-reduce:transition-none md:hidden dark:text-indigo-400",
            isSearchOpen && "visible -mr-1 ml-1 max-w-24 px-2 opacity-100",
          )}
        >
          Cancel
        </button>
      </search>
      {user === null && isSearchOpen && query.trim() === "" && (
        <div className="pointer-events-auto mt-2 w-fit animate-in fade-in slide-in-from-top-2 motion-reduce:animate-none md:hidden">
          <SignInButton />
        </div>
      )}
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  );
}
