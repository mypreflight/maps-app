import { twMerge } from "tailwind-merge";
import { FlightCategory } from "~/features/airport/model/metar.model";

const TONES: Record<FlightCategory, string> = {
  [FlightCategory.Vfr]: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300",
  [FlightCategory.Mvfr]: "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300",
  [FlightCategory.Ifr]: "bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300",
  [FlightCategory.Lifr]: "bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300",
};

const NAMES: Record<FlightCategory, string> = {
  [FlightCategory.Vfr]: "Visual flight rules conditions",
  [FlightCategory.Mvfr]: "Marginal visual flight rules conditions",
  [FlightCategory.Ifr]: "Instrument flight rules conditions",
  [FlightCategory.Lifr]: "Low instrument flight rules conditions",
};

export function flightCategoryTone(category: FlightCategory): string {
  return TONES[category];
}

type Props = {
  category: FlightCategory;
  className?: string;
};

export function FlightCategoryBadge({ category, className }: Props) {
  return (
    <span
      title={NAMES[category]}
      className={twMerge(
        "inline-flex items-center rounded px-1.5 font-mono text-[0.6875rem] leading-4 font-bold",
        TONES[category],
        className,
      )}
    >
      {category}
      <span className="sr-only">: {NAMES[category]}</span>
    </span>
  );
}
