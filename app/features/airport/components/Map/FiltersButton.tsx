import { Spinner } from "flowbite-react";
import { LuSlidersHorizontal } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { ROUND_BUTTON } from "~/features/airport/components/Map/roundButton";

type Props = {
  /** While the airport is drawn there is nothing to filter, so the button's place says that it is coming. */
  isLoading: boolean;
  isOpen: boolean;
  onClick: () => void;
};

export function FiltersButton({ isLoading, isOpen, onClick }: Props) {
  if (isLoading) {
    return (
      <p role="status" className={twMerge(ROUND_BUTTON, "pointer-events-none animate-in fade-in")}>
        <Spinner aria-hidden size="sm" color="indigo" />
        <span className="sr-only">Drawing the airport</span>
      </p>
    );
  }

  return (
    <button
      type="button"
      aria-label="Filters"
      title="Filters"
      aria-expanded={isOpen}
      onClick={onClick}
      className={twMerge(
        ROUND_BUTTON,
        "pointer-events-auto cursor-pointer animate-in fade-in aria-expanded:text-indigo-600 dark:aria-expanded:text-indigo-400",
      )}
    >
      <LuSlidersHorizontal aria-hidden className="size-5" />
    </button>
  );
}
