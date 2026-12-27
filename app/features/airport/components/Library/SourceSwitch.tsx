import type { ReactNode } from "react";

export type SourceSwitchTone = "plain" | "tinted";

const TRACKS: Record<SourceSwitchTone, string> = {
  plain: "gap-0.5 rounded-lg border border-gray-200 p-0.5 dark:border-gray-800",
  tinted: "rounded-md bg-gray-100 p-0.5 dark:bg-gray-800",
};

const BUTTONS: Record<SourceSwitchTone, string> = {
  plain: "rounded-md px-2.5 py-1 text-xs font-medium",
  tinted: "cursor-pointer rounded px-1.5 py-0.5 text-xs font-semibold [&_svg]:size-3",
};

const SELECTED: Record<SourceSwitchTone, string> = {
  plain: "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300",
  tinted: "bg-white text-indigo-600 dark:bg-gray-900 dark:text-indigo-300",
};

type Props<Source extends string> = {
  label: string;
  sources: Source[];
  selected: Source;
  onSelect: (source: Source) => void;
  renderSource: (source: Source) => ReactNode;
  tone?: SourceSwitchTone;
};

export function SourceSwitch<Source extends string>({
  label,
  sources,
  selected,
  onSelect,
  renderSource,
  tone = "plain",
}: Props<Source>) {
  return (
    <fieldset aria-label={label} className={`inline-flex min-w-0 max-w-full overflow-x-auto ${TRACKS[tone]}`}>
      {sources.map((source) => (
        <button
          key={source}
          type="button"
          aria-pressed={source === selected}
          onClick={() => onSelect(source)}
          className={`inline-flex shrink-0 items-center whitespace-nowrap transition-colors ${BUTTONS[tone]} ${
            source === selected
              ? SELECTED[tone]
              : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          }`}
        >
          {renderSource(source)}
        </button>
      ))}
    </fieldset>
  );
}
