import React, { useMemo } from "react";
import { NotamRecord } from "~/features/notam/components/NotamRecord";
import { translateNotamSeverity } from "~/features/notam/i18n";
import { groupNotams, tallyBySeverity } from "~/features/notam/model/calculation/notamOrder.calculation";
import type { Notam } from "~/features/notam/model/notam.model";
import { FieldLabel } from "~/shared/ui/Display/FieldLabel";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";

const SUMMARY_MIN_RECORDS = 6;

export type AskedNotam = {
  notamId: string;
  /** New each time it is asked for. */
  key: string;
};

type Props = {
  notams: Notam[];
  asked?: AskedNotam | null;
};

type SeverityTallyProps = Pick<Props, "notams">;

export function NotamList({ notams, asked = null }: Props) {
  const { inForce, upcoming } = useMemo(() => groupNotams(notams, new Date()), [notams]);
  const isSplit = inForce.length > 0 && upcoming.length > 0;

  return (
    <div className="space-y-4">
      {notams.length >= SUMMARY_MIN_RECORDS && <SeverityTally notams={notams} />}
      {inForce.length > 0 && <NotamGroup heading={isSplit ? "In force" : null} notams={inForce} asked={asked} />}
      {upcoming.length > 0 && (
        <NotamGroup heading={isSplit ? "Not yet in force" : null} notams={upcoming} asked={asked} />
      )}
    </div>
  );
}

function SeverityTally({ notams }: SeverityTallyProps) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
      {tallyBySeverity(notams).map((tally) => (
        <span key={tally.severity} className="flex items-baseline gap-1.5">
          <span className="font-mono text-sm font-bold tabular-nums text-gray-900 dark:text-white">{tally.count}</span>
          <FigureLabel>{translateNotamSeverity(tally.severity)}</FigureLabel>
        </span>
      ))}
    </p>
  );
}

type NotamGroupProps = {
  heading: string | null;
  notams: Notam[];
  asked: AskedNotam | null;
};

function NotamGroup({ heading, notams, asked }: NotamGroupProps) {
  return (
    <section className="space-y-2">
      {heading && <RuledHeading>{heading}</RuledHeading>}
      {notams.map((notam) => (
        <NotamRecord key={notam.notamId} notam={notam} askedFor={asked?.notamId === notam.notamId ? asked.key : null} />
      ))}
    </section>
  );
}

type RuledHeadingProps = {
  children: React.ReactNode;
};

function RuledHeading({ children }: RuledHeadingProps) {
  return (
    <h3 className="flex items-center gap-3">
      <FieldLabel>{children}</FieldLabel>
      <span aria-hidden className="h-px flex-1 bg-gray-200 dark:bg-gray-800" />
    </h3>
  );
}
