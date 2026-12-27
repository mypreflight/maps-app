import React, { type ReactNode } from "react";

export type StackedChipTone = "success" | "warning" | "neutral";

const EDGE: Record<StackedChipTone, string> = {
  success: "border-green-200 dark:border-green-900",
  warning: "border-amber-200 dark:border-amber-900",
  neutral: "border-gray-200 dark:border-gray-700",
};

const VALUE: Record<StackedChipTone, string> = {
  success: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  warning: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400",
  neutral: "bg-white text-gray-700 dark:bg-gray-900 dark:text-gray-200",
};

type Props = {
  tone: StackedChipTone;
  top: ReactNode;
  spoken: string;
  children: ReactNode;
};

export function StackedChip({ tone, top, spoken, children }: Props) {
  return (
    <span
      className={`relative inline-flex min-w-18 shrink-0 flex-col overflow-hidden rounded-lg border bg-white text-center dark:bg-gray-900 ${EDGE[tone]}`}
    >
      <span className="sr-only">{spoken}</span>
      <span
        aria-hidden={true}
        className="flex h-5 items-center justify-center gap-1.5 bg-gray-50 px-2 text-2xs font-bold uppercase leading-none tracking-wider text-gray-500 *:[text-box:trim-both_cap_alphabetic] dark:bg-gray-800 dark:text-gray-400"
      >
        {top}
      </span>
      <span
        aria-hidden={true}
        className={`flex h-6 items-center justify-center gap-1.5 whitespace-nowrap border-t px-2 text-2xs font-bold leading-none *:[text-box:trim-both_cap_alphabetic] ${EDGE[tone]} ${VALUE[tone]}`}
      >
        {children}
      </span>
    </span>
  );
}

export function ChipSeparator() {
  return <span className="h-3 w-px shrink-0 bg-current opacity-30" />;
}

type ChipWordProps = {
  children: ReactNode;
};

export function ChipWord({ children }: ChipWordProps) {
  return <span className="uppercase tracking-wider">{children}</span>;
}

type ChipFigureProps = {
  children: ReactNode;
};

export function ChipFigure({ children }: ChipFigureProps) {
  return <span className="font-mono text-xs">{children}</span>;
}
