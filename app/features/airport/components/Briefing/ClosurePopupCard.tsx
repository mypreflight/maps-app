import { type KeyboardEvent, useEffect, useRef } from "react";
import { LuX } from "react-icons/lu";
import { ClosureLines } from "~/features/airport/components/Briefing/ClosureLines";
import type { ClosureSource, ReportedClosure } from "~/features/airport/model/closure.model";

type Props = {
  kind: "Runway" | "Taxiway";
  name: string;
  closures: ReportedClosure[];
  onOpenSource?: (source: ClosureSource) => void;
  onClose: () => void;
};

/** The popup of closed ground that has nothing else to say than its closures. */
export function ClosurePopupCard({ kind, name, closures, onOpenSource, onClose }: Props) {
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    cardRef.current?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
  };

  return (
    <section
      ref={cardRef}
      tabIndex={-1}
      aria-label={`${kind} ${name}`}
      onKeyDown={onKeyDown}
      className="w-75 text-start outline-none"
    >
      <header className="flex items-center gap-2 ps-3 pe-1 pt-1.5">
        <h3 className="font-mono text-base leading-6 font-bold text-gray-900 dark:text-white">{name}</h3>
        <p className="min-w-0 flex-1 truncate text-xs text-gray-500 dark:text-gray-400">{kind}</p>
        <button
          type="button"
          aria-label={`Close ${kind.toLowerCase()} details`}
          onClick={onClose}
          className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
        >
          <LuX aria-hidden className="size-3.5" />
        </button>
      </header>
      <div className="flex flex-col gap-1.5 px-3 pt-0.5 pb-2">
        <ClosureLines closures={closures} onOpenSource={onOpenSource} />
      </div>
    </section>
  );
}
