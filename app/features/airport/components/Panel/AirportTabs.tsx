import { type KeyboardEvent, useRef } from "react";
import { AIRPORT_TABS, type AirportTab, TAB_NAMES } from "~/features/airport/model/airportTab.model";

type Props = {
  /** What the ids of the tabs and of their panel start with. */
  id: string;
  current: AirportTab;
  onChange: (tab: AirportTab) => void;
};

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

export function AirportTabs({ id, current, onChange }: Props) {
  const list = useRef<HTMLDivElement>(null);

  const step = (event: KeyboardEvent) => {
    const by = STEPS[event.key];
    if (by === undefined) return;
    event.preventDefault();
    const next = (AIRPORT_TABS.indexOf(current) + by + AIRPORT_TABS.length) % AIRPORT_TABS.length;
    onChange(AIRPORT_TABS[next]);
    list.current?.querySelectorAll<HTMLElement>("[role=tab]")[next].focus();
  };

  return (
    <div
      ref={list}
      role="tablist"
      aria-label="About this airport"
      className="flex gap-6 border-b border-gray-200 px-4 md:px-4.5 dark:border-gray-700"
    >
      {AIRPORT_TABS.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          id={`${id}-${tab}`}
          aria-selected={tab === current}
          aria-controls={`${id}-panel`}
          tabIndex={tab === current ? 0 : -1}
          onClick={() => onChange(tab)}
          onKeyDown={step}
          className="-mb-px h-11 cursor-pointer border-b-2 border-transparent text-[0.9375rem] font-semibold text-gray-500 transition-colors hover:text-gray-900 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 aria-selected:border-current aria-selected:text-indigo-600 motion-reduce:transition-none dark:text-gray-400 dark:hover:text-white dark:aria-selected:text-indigo-400"
        >
          {TAB_NAMES[tab]}
        </button>
      ))}
    </div>
  );
}
