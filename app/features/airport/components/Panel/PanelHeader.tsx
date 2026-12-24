import { TextInput } from "flowbite-react";
import { type FormEvent, type ReactNode, useRef } from "react";
import { LuSearch, LuX } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { SHELL_BARS_QUERY, useMediaQuery } from "~/shared/hooks/useMediaQuery";
import { MapsLogo } from "~/shared/ui/MapsLogo";

type Props = {
  query: string;
  onQueryChange: (query: string) => void;
  onQuerySubmit: () => void;
  /** On a phone the search takes the whole screen while it is open. */
  isSearchOpen: boolean;
  onSearchOpenChange: (isOpen: boolean) => void;
  status: ReactNode;
};

const PHONE_BAR =
  "max-md:pointer-events-none max-md:absolute max-md:inset-x-0 max-md:top-0 max-md:z-30 max-md:h-[calc(var(--safe-top)+3.75rem)] max-md:px-3.5 max-md:pt-[calc(var(--safe-top)+0.5rem)]";
const PHONE_FIELD =
  "[&_input]:max-md:text-ellipsis [&_input]:max-md:h-11 [&_input]:max-md:rounded-lg [&_input]:max-md:border-gray-200 [&_input]:max-md:bg-white [&_input]:max-md:text-base [&_input]:max-md:dark:border-gray-700 [&_input]:max-md:dark:bg-gray-900";
const PHONE_OPEN_FIELD = "[&_input]:max-md:bg-gray-100 [&_input]:max-md:dark:bg-gray-800";

export function PanelHeader({ query, onQueryChange, onQuerySubmit, isSearchOpen, onSearchOpenChange, status }: Props) {
  const isWide = useMediaQuery(SHELL_BARS_QUERY);
  const inputRef = useRef<HTMLInputElement>(null);

  const clear = () => {
    onQueryChange("");
    inputRef.current?.focus();
  };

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
    <div
      className={twMerge(
        PHONE_BAR,
        "flex md:flex-col md:gap-3.5 md:border-b md:border-gray-200 md:px-4 md:pt-4 md:pb-3.5 md:dark:border-gray-700",
        isSearchOpen && "max-md:bg-white max-md:dark:bg-gray-900",
      )}
    >
      <div
        className={twMerge(
          "flex shrink-0 items-center max-md:mr-3.5 max-md:h-11 max-md:max-w-48 max-md:transition-[max-width,margin,opacity] max-md:duration-300 max-md:ease-out motion-reduce:transition-none",
          isSearchOpen && "max-md:invisible max-md:mr-0 max-md:max-w-0 max-md:overflow-hidden max-md:opacity-0",
        )}
      >
        <Link
          to="/"
          aria-label="MyPreflight Maps, every airport"
          className="pointer-events-auto rounded whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 max-md:flex max-md:min-h-11 max-md:items-center"
        >
          <MapsLogo className="map-wordmark text-base leading-none md:text-xl md:leading-none" />
        </Link>
      </div>
      <search className="pointer-events-auto flex min-w-0 flex-1 items-center max-md:h-11 md:block md:flex-none">
        <form onSubmit={submit} className="relative min-w-0 flex-1">
          <label htmlFor="airport-search" className="sr-only">
            Search airports
          </label>
          <TextInput
            ref={inputRef}
            id="airport-search"
            type="text"
            enterKeyHint="search"
            icon={LuSearch}
            className={twMerge(
              "[&_input]:pe-11",
              PHONE_FIELD,
              query === "" && "[&_input]:max-md:pe-3",
              isSearchOpen && PHONE_OPEN_FIELD,
            )}
            value={query}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder={isWide || isSearchOpen ? "Airport, city or code" : "Airport or code"}
            onChange={(event) => onQueryChange(event.target.value)}
            onFocus={() => onSearchOpenChange(true)}
          />
          {query !== "" && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={clear}
              className="absolute inset-y-0 right-1 my-auto flex size-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-indigo-500 pointer-coarse:size-11 dark:text-gray-400 dark:hover:bg-gray-800"
            >
              <LuX aria-hidden className="size-4" />
            </button>
          )}
        </form>
        {isSearchOpen && (
          <button
            type="button"
            onClick={cancel}
            className="-mr-2 ml-1 h-11 shrink-0 rounded-lg px-2 text-base text-indigo-600 active:opacity-50 focus-visible:outline-2 focus-visible:outline-indigo-500 md:hidden dark:text-indigo-400"
          >
            Cancel
          </button>
        )}
      </search>
      {status !== null && (
        <p role="status" className="hidden text-sm text-gray-700 md:block dark:text-gray-200">
          {status}
        </p>
      )}
    </div>
  );
}
