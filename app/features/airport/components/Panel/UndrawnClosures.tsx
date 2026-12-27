import { useId, useState } from "react";
import { LuChevronDown, LuTriangleAlert } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { ClosureSourceName } from "~/features/airport/components/Briefing/ClosureSourceName";
import type { ClosureSource, ReportedClosure } from "~/features/airport/model/closure.model";
import { closureLines } from "~/features/airport/model/mapper/closureWords.mapper";

type Props = {
  undrawn: ReportedClosure[];
  unread: ClosureSource[];
  isMissingNotams: boolean;
  onOpenSource: (source: ClosureSource) => void;
};

/** What is closed but not red on the map, so nothing the ATIS or a NOTAM closes goes unsaid. The app hangs it on its map. */
export function UndrawnClosures({ undrawn, unread, isMissingNotams, onOpenSource }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const listId = useId();
  const lines = closureLines(undrawn);
  const count = lines.length + unread.length;

  if (count === 0 && !isMissingNotams) return null;

  return (
    <section
      aria-label="Closures not on the map"
      className="border-b border-gray-200 text-gray-700 dark:border-gray-700 dark:text-gray-200"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setIsOpen((value) => !value)}
        className="flex h-11 w-full cursor-pointer items-center gap-2.5 px-4 text-[0.9375rem] hover:bg-gray-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 md:px-4.5 dark:hover:bg-gray-800"
      >
        <LuTriangleAlert aria-hidden className="size-4.5 shrink-0 text-amber-700 dark:text-amber-400" />
        <span className="flex-1 text-start">
          {count === 0 ? "NOTAM closures missing" : `${count} ${count === 1 ? "closure" : "closures"} not on the map`}
        </span>
        <LuChevronDown
          aria-hidden
          className={twMerge("size-4.5 shrink-0 text-gray-500 dark:text-gray-400", isOpen && "rotate-180")}
        />
      </button>
      <ul
        id={listId}
        hidden={!isOpen}
        className="divide-y divide-gray-200 border-t border-gray-200 text-sm dark:divide-gray-700 dark:border-gray-700"
      >
        {isMissingNotams && (
          <li className="px-4 py-2.5 md:px-4.5">
            The NOTAMs could not be loaded, so the map shows only what the ATIS closes.
          </li>
        )}
        {lines.map(({ place, words, statements }) => (
          <li key={`${place}-${words}-${statements[0].source.name}`} className="px-4 py-2.5 md:px-4.5">
            <span className="font-medium text-gray-900 dark:text-white">{place}</span>
            <span className="block">{words}</span>
            <span className="flex flex-wrap gap-x-3">
              {[...new Map(statements.map(({ source }) => [source.name, source])).values()].map((source) => (
                <ClosureSourceName key={source.name} source={source} onOpen={onOpenSource} />
              ))}
            </span>
          </li>
        ))}
        {unread.map((source) => (
          <li key={source.name} className="px-4 py-2.5 md:px-4.5">
            <ClosureSourceName source={source} onOpen={onOpenSource} />
            <span className="block">Closes something the map can't show. Read its text.</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
