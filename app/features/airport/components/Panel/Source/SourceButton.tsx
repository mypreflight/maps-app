import { useState } from "react";
import { LuSettings } from "react-icons/lu";
import { SourceDialog } from "~/features/airport/components/Panel/Source/SourceDialog";
import type { WeatherSource } from "~/features/airport/model/airport.model";
import { SOURCE_SETTINGS } from "~/features/airport/model/sourceSettings.model";
import type { SourceSetting } from "~/features/auth/model/auth.model";

type Props = {
  setting: SourceSetting;
  /** What shows now. It is the other source where the chosen one has nothing. */
  inUse: WeatherSource;
};

/** Names the source in use, and opens the choice between them. */
export function SourceButton({ setting, inUse }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const { title, options } = SOURCE_SETTINGS[setting];
  const shown = options.find(({ source }) => source === inUse) ?? options[0];

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`${title}: ${shown.name}. Change`}
        onClick={() => setIsOpen(true)}
        className="inline-flex h-8 min-w-0 cursor-pointer items-center gap-1.5 rounded-full border border-gray-200 pr-2.5 pl-3 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 motion-reduce:transition-none pointer-coarse:h-10 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
      >
        <span className="truncate">{shown.name}</span>
        <LuSettings aria-hidden className="size-4 shrink-0 text-gray-500 dark:text-gray-400" />
      </button>
      {isOpen && <SourceDialog setting={setting} onClose={() => setIsOpen(false)} />}
    </>
  );
}
