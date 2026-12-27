import { useEffect, useId, useRef, useState } from "react";
import { LuArrowUpRight, LuLogOut } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { APP_URL } from "~/consts";
import { ROUND_BUTTON } from "~/features/airport/components/Map/roundButton";
import { toInitials } from "~/features/auth/model/mapper/initials.mapper";

type Props = {
  name: string;
  onSignOut: () => void;
};

const ITEM =
  "flex h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl px-3 text-[0.9375rem] text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-gray-200 dark:hover:bg-gray-800";

/** Who is signed in, the way to the app and the way out. It hangs from the end of the button nearest the screen's edge. */
export function AccountMenu({ name, onSignOut }: Props) {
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
        className={twMerge(
          ROUND_BUTTON,
          "cursor-pointer text-[0.9375rem] font-bold text-indigo-600 dark:text-indigo-400",
        )}
      >
        {toInitials(name)}
      </button>
      {isOpen && (
        <section
          id={id}
          aria-label="Account"
          className="absolute top-[calc(100%+0.625rem)] left-0 z-10 w-59 animate-in rounded-[1.75rem] border border-gray-200 bg-white p-2 duration-150 fade-in slide-in-from-top-1.5 motion-reduce:animate-none md:right-0 md:left-auto dark:border-gray-700 dark:bg-gray-900"
        >
          <p className="truncate px-3 pt-2 pb-2.5 text-[0.9375rem]/5 font-semibold text-gray-900 dark:text-white">
            {name}
          </p>
          <a href={APP_URL} className={ITEM}>
            Open MyPreflight
            <LuArrowUpRight aria-hidden className="size-4.5" />
          </a>
          <button type="button" onClick={onSignOut} className={ITEM}>
            Sign out
            <LuLogOut aria-hidden className="size-4.5" />
          </button>
        </section>
      )}
    </div>
  );
}
