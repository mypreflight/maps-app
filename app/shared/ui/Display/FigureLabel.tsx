import React from "react";
import { twMerge } from "tailwind-merge";

export const FIGURE_LABEL = "text-xs text-gray-500 dark:text-gray-400";

type Props = {
  children: React.ReactNode;
  className?: string;
};

export function FigureLabel({ children, className }: Props) {
  return <span className={twMerge("block", FIGURE_LABEL, className)}>{children}</span>;
}
