import { Button } from "flowbite-react";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LuX } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { useAuth } from "~/app-state/useAuth";
import type { WeatherSource } from "~/features/airport/model/airport.model";
import { SOURCE_SETTINGS } from "~/features/airport/model/sourceSettings.model";
import type { SourceSetting } from "~/features/auth/model/auth.model";

type Props = {
  setting: SourceSetting;
  onClose: () => void;
};

/** The sources of the weather or the ATIS, each saying whether it is real life. On a phone it stands on the bottom edge. */
export function SourceDialog({ setting, onClose }: Props) {
  const { user, changeSource } = useAuth();
  const { title, options, chosen } = SOURCE_SETTINGS[setting];
  const current = chosen(user);
  const [selected, setSelected] = useState<WeatherSource>(current);
  const [isSaving, setIsSaving] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const save = async () => {
    setIsSaving(true);
    setHasFailed(false);
    try {
      await changeSource(setting, selected);
      onClose();
    } catch {
      setHasFailed(true);
      setIsSaving(false);
    }
  };

  return createPortal(
    // biome-ignore lint/a11y/useKeyWithClickEvents: a press beside the dialog closes it, and Escape does so by itself
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose();
      }}
      className="m-auto w-full max-w-md animate-in rounded-[1.75rem] border border-gray-200 bg-white p-0 text-gray-900 duration-200 fade-in slide-in-from-bottom-4 backdrop:bg-gray-950/50 motion-reduce:animate-none max-md:mb-0 max-md:max-w-none max-md:rounded-b-none max-md:border-x-0 max-md:border-b-0 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
    >
      <div className="flex flex-col gap-4 p-5 max-md:pb-[calc(var(--safe-bottom)+1.25rem)]">
        <header className="flex items-center justify-between gap-4">
          <h2 id={`${id}-title`} className="text-lg/6 font-bold">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 pointer-coarse:size-10 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
          >
            <LuX aria-hidden className="size-4.5" />
          </button>
        </header>
        <fieldset disabled={isSaving} aria-labelledby={`${id}-title`} className="flex flex-col gap-2.5">
          {options.map(({ source, name, description, realism: { label, icon: Icon, isReal } }) => (
            <label
              key={source}
              className="flex cursor-pointer items-start gap-3 rounded-2xl border border-gray-200 px-4 py-3.5 transition-colors hover:bg-gray-50 has-checked:border-indigo-600 has-checked:bg-indigo-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-indigo-500 motion-reduce:transition-none dark:border-gray-700 dark:hover:bg-gray-800 dark:has-checked:border-indigo-400 dark:has-checked:bg-indigo-500/15"
            >
              <input
                type="radio"
                name={id}
                value={source}
                checked={selected === source}
                onChange={() => setSelected(source)}
                aria-labelledby={`${id}-${source}`}
                aria-describedby={`${id}-${source}-about`}
                className="mt-0.5 size-4 shrink-0 cursor-pointer accent-indigo-600 outline-none dark:accent-indigo-400"
              />
              <span className="flex min-w-0 flex-col gap-1">
                <span id={`${id}-${source}`} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-[0.9375rem]/5 font-semibold">{name}</span>
                  <span
                    className={twMerge(
                      "inline-flex items-center gap-1 rounded-full px-2 text-xs/5 font-semibold",
                      isReal
                        ? "bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-300"
                        : "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
                    )}
                  >
                    <Icon aria-hidden className="size-3.5 shrink-0" />
                    {label}
                  </span>
                </span>
                <span id={`${id}-${source}-about`} className="text-sm/5 text-gray-600 dark:text-gray-300">
                  {description}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        {hasFailed && (
          <p role="alert" className="text-sm/5 text-red-700 dark:text-red-300">
            The source wasn’t changed. Check your connection and try again.
          </p>
        )}
        <footer className="flex items-center justify-between gap-4">
          <p className="text-[0.8125rem]/4.5 text-gray-600 dark:text-gray-400">
            Changes it in the MyPreflight app too.
          </p>
          <Button
            color="indigo"
            pill
            disabled={isSaving || selected === current}
            onClick={save}
            className="h-11 shrink-0 px-6 text-[0.9375rem] font-semibold"
          >
            {isSaving ? "Saving…" : "Save"}
          </Button>
        </footer>
      </div>
    </dialog>,
    document.body,
  );
}
