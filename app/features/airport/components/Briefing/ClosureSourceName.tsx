import { LuArrowRight } from "react-icons/lu";
import type { ClosureSource } from "~/features/airport/model/closure.model";

type Props = {
  source: ClosureSource;
  onOpen?: (source: ClosureSource) => void;
};

/** Who closes something, which opens that ATIS or NOTAM where the page has it. */
export function ClosureSourceName({ source, onOpen }: Props) {
  if (onOpen === undefined) {
    return <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{source.name}</span>;
  }

  return (
    <button
      type="button"
      aria-label={`Open ${source.name}`}
      onClick={() => onOpen(source)}
      className="inline-flex cursor-pointer items-center gap-1 rounded text-xs font-medium text-indigo-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-400"
    >
      {source.name}
      <LuArrowRight aria-hidden className="size-3" />
    </button>
  );
}
