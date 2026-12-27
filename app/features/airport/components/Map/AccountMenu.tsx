import { useEffect, useId, useRef, useState } from "react";
import { LuArrowUpRight, LuLogOut } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { APP_URL } from "~/consts";
import { ROUND_BUTTON } from "~/features/airport/components/Map/roundButton";
import { toInitials } from "~/features/auth/model/mapper/initials.mapper";

type Props = {
  name: string;
  email: string;
  onSignOut: () => void;
  /** In the search bar, as on a phone, instead of among the round buttons over the map. */
  isInSearch?: boolean;
};

const ITEM =
  "flex h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 text-[0.9375rem] text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-gray-200 dark:hover:bg-gray-800";

const BUTTON_IN_SEARCH =
  "flex size-11 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-indigo-500";
/** Under the search bar at the screen's edge, because Cancel moves the button and a narrow phone has no room beside it. */
const MENU_IN_SEARCH = "fixed top-[calc(var(--safe-top)+4.25rem)] right-3";
const INITIALS_IN_SEARCH =
  "flex size-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200";

/** Who is signed in, then the way to the app and the way out. */
export function AccountMenu({ name, email, onSignOut, isInSearch = false }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!isOpen) return;
    const closeOutside = ({ target }: PointerEvent) => {
      if (!frame.current?.contains(target as Node)) setIsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setIsOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", closeOutside, true);
    document.addEventListener("keydown", closeOnEscape, true);
    return () => {
      document.removeEventListener("pointerdown", closeOutside, true);
      document.removeEventListener("keydown", closeOnEscape, true);
    };
  }, [isOpen]);

  return (
    <div ref={frame} className="relative">
      <button
        ref={button}
        type="button"
        aria-label={`Account: ${name}`}
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => setIsOpen((value) => !value)}
        className={
          isInSearch
            ? BUTTON_IN_SEARCH
            : twMerge(ROUND_BUTTON, "cursor-pointer text-[0.9375rem] font-bold text-indigo-600 dark:text-indigo-400")
        }
      >
        <span className={isInSearch ? INITIALS_IN_SEARCH : undefined}>{toInitials(name)}</span>
      </button>
      {isOpen && (
        <section
          id={id}
          aria-label="Account"
          className={twMerge(
            "absolute top-[calc(100%+0.625rem)] right-0 z-10 w-64 animate-in divide-y divide-gray-200 rounded-[1.75rem] border border-gray-200 bg-white duration-150 fade-in slide-in-from-top-1.5 motion-reduce:animate-none dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-900",
            isInSearch && MENU_IN_SEARCH,
          )}
        >
          <div className="px-5 py-3.5">
            <p className="truncate text-[0.9375rem]/5 font-semibold text-gray-900 dark:text-white">{name}</p>
            <p className="mt-0.5 truncate text-[0.8125rem]/5 text-gray-500 dark:text-gray-400">{email}</p>
          </div>
          <div className="p-2">
            <a href={APP_URL} className={ITEM}>
              Open MyPreflight
              <LuArrowUpRight aria-hidden className="size-4.5" />
            </a>
            <button type="button" onClick={onSignOut} className={ITEM}>
              Sign out
              <LuLogOut aria-hidden className="size-4.5" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
