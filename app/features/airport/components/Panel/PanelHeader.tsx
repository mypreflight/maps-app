import { TextInput } from "flowbite-react";
import { type FormEvent, type ReactNode, useRef } from "react";
import { LuChevronDown, LuChevronUp, LuSearch, LuX } from "react-icons/lu";
import { Link } from "react-router";
import { Wordmark } from "~/shared/ui/Wordmark";

type Props = {
  query: string;
  onQueryChange: (query: string) => void;
  onQuerySubmit: () => void;
  isExpanded: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  status: ReactNode;
};

export function PanelHeader({ query, onQueryChange, onQuerySubmit, isExpanded, onExpandedChange, status }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const Chevron = isExpanded ? LuChevronDown : LuChevronUp;

  const clear = () => {
    onQueryChange("");
    inputRef.current?.focus();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onQuerySubmit();
  };

  return (
    <div className="flex flex-col gap-3.5 border-b border-gray-200 px-4 pt-4 pb-3.5 dark:border-gray-700">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/"
          aria-label="MyPreflight Maps, every airport"
          className="rounded text-xl leading-none text-indigo-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-400"
        >
          <Wordmark />
        </Link>
        <div className="flex items-center gap-1">
          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Maps</span>
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-label={isExpanded ? "Hide the airport list" : "Show the airport list"}
            onClick={() => onExpandedChange(!isExpanded)}
            className="-my-3 -mr-3 flex size-11 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-indigo-500 md:hidden dark:text-gray-300 dark:hover:bg-gray-800"
          >
            <Chevron aria-hidden className="size-5" />
          </button>
        </div>
      </div>
      <search>
        <form onSubmit={submit} className="relative">
          <label htmlFor="airport-search" className="sr-only">
            Search airports
          </label>
          <TextInput
            ref={inputRef}
            id="airport-search"
            type="text"
            enterKeyHint="search"
            icon={LuSearch}
            className="[&_input]:pe-11"
            value={query}
            autoComplete="off"
            spellCheck={false}
            placeholder="Airport, city or code"
            onChange={(event) => onQueryChange(event.target.value)}
            onFocus={() => onExpandedChange(true)}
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
      </search>
      {status !== null && (
        <p role="status" className="hidden text-sm text-gray-700 md:block dark:text-gray-200">
          {status}
        </p>
      )}
    </div>
  );
}
