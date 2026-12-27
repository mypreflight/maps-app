import type { ReactNode } from "react";

type Props = {
  icon: ReactNode;
  title: string;
  children?: ReactNode;
};

/** One thing about an airport: its icon, what it is, and under that its value. */
export function Fact({ icon, title, children }: Props) {
  return (
    <div className="flex gap-2.5 text-[0.9375rem]/5">
      <span className="flex h-5 w-4.5 shrink-0 items-center justify-center">{icon}</span>
      <div className="min-w-0">
        <p className="font-semibold text-gray-900 dark:text-white">{title}</p>
        {children}
      </div>
    </div>
  );
}
