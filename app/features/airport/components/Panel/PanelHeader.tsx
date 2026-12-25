import { TextInput } from "flowbite-react";
import type { FormEvent, ReactNode, RefObject } from "react";
import { LuSearch, LuX } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import pin from "~/assets/pin.svg";
import { IconSwap } from "~/shared/ui/Display/IconSwap";
import { MapsLogo } from "~/shared/ui/MapsLogo";

type Props = {
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (query: string) => void;
  onQuerySubmit: () => void;
  /** On a phone the search takes the whole screen while it is open. */
  isSearchOpen: boolean;
  onSearchOpenChange: (isOpen: boolean) => void;
  onClear: () => void;
  status: ReactNode;
};

const PHONE_BAR =
  "max-md:pointer-events-none max-md:absolute max-md:inset-x-0 max-md:top-0 max-md:z-30 max-md:px-3 max-md:pt-[calc(var(--safe-top)+0.375rem)]";
/** On a phone the field is a capsule with the pin in it, which `search-ground` grows from. */
const PHONE_FIELD =
  "[&_input]:max-md:h-13 [&_input]:max-md:rounded-full [&_input]:max-md:border-gray-200 [&_input]:max-md:bg-white [&_input]:max-md:ps-13 [&_input]:max-md:pe-12 [&_input]:max-md:text-[1.0625rem] [&_input]:max-md:focus:border-gray-200 [&_input]:max-md:focus:ring-0 [&_input]:max-md:dark:border-gray-700 [&_input]:max-md:dark:bg-gray-900 [&_input]:max-md:dark:focus:border-gray-700";
const PHONE_FIELD_AT_REST = "[&_input]:max-md:cursor-pointer [&_input]:max-md:placeholder-transparent";
const WIDE_ICON = { field: { icon: { base: "max-md:hidden" } } };

export function PanelHeader({
  inputRef,
  query,
  onQueryChange,
  onQuerySubmit,
  onClear,
  isSearchOpen,
  onSearchOpenChange,
  status,
}: Props) {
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
      )}
    >
      <div className="hidden shrink-0 items-center md:flex">
        <Link
          to="/"
          aria-label="MyPreflight Maps, every airport"
          className="rounded whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          <MapsLogo />
        </Link>
      </div>
      <search className="pointer-events-auto flex min-w-0 flex-1 items-center md:block md:flex-none">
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
            theme={WIDE_ICON}
            className={twMerge(
              "[&_input]:pe-11",
              PHONE_FIELD,
              !isSearchOpen && PHONE_FIELD_AT_REST,
              query === "" && "[&_input]:max-md:pe-3",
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
            className="pointer-events-none absolute inset-y-0 left-3 flex w-7 items-center justify-center text-gray-600 md:hidden dark:text-gray-400"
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
              className="pointer-events-none absolute inset-y-0 right-4 left-13 flex items-center justify-between gap-2 text-[1.0625rem] text-gray-600 md:hidden dark:text-gray-400"
            >
              <span className="truncate">Search MyPreflight Maps</span>
              <LuSearch className="size-5.5 shrink-0" />
            </span>
          )}
          {query !== "" && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={onClear}
              className="absolute inset-y-0 right-1 my-auto flex size-9 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-indigo-500 max-md:rounded-full max-md:hover:bg-transparent pointer-coarse:size-11 dark:text-gray-400 dark:hover:bg-gray-800 max-md:dark:hover:bg-transparent"
            >
              <span className="flex items-center justify-center max-md:size-5 max-md:rounded-full max-md:bg-gray-500 max-md:text-white max-md:dark:bg-gray-400 max-md:dark:text-gray-900">
                <LuX aria-hidden className="size-4 max-md:size-3 max-md:stroke-3" />
              </span>
            </button>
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
      {status !== null && (
        <p role="status" className="text-sm text-gray-700 max-md:sr-only dark:text-gray-200">
          {status}
        </p>
      )}
    </div>
  );
}
