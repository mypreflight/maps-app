import { ClosureSourceName } from "~/features/airport/components/Briefing/ClosureSourceName";
import { type ClosureSource, ClosureSourceKind, type ReportedClosure } from "~/features/airport/model/closure.model";
import { type ClosureStatement, closureLines } from "~/features/airport/model/mapper/closureWords.mapper";
import { dateToZuluStamp } from "~/shared/ui/Date/zuluStamp";

type Props = {
  closures: ReportedClosure[];
  onOpenSource?: (source: ClosureSource) => void;
};

function endWords({ source, validTo, isEndEstimated }: ClosureStatement): string | null {
  if (source.kind === ClosureSourceKind.Atis) {
    return null;
  }
  if (validTo === null) {
    return "no end stated";
  }

  return `until ${dateToZuluStamp(new Date(validTo))}${isEndEstimated ? ", estimated" : ""}`;
}

/** What a popup says of the closures of its own runway, taxiway or stand: who says so, until when and in which words. */
export function ClosureLines({ closures, onOpenSource }: Props) {
  return closureLines(closures).map(({ place, words, statements }) => (
    <div key={`${place}-${words}`} className="flex flex-col gap-1.5 pb-1">
      <p className="text-sm font-medium text-red-700 dark:text-red-400">{words}</p>
      {statements.map((statement) => (
        <div key={`${statement.source.name}-${statement.text}`} className="flex flex-col gap-0.5">
          <p className="flex flex-wrap items-baseline justify-between gap-x-2">
            <ClosureSourceName source={statement.source} onOpen={onOpenSource} />
            <span className="text-xs text-gray-500 dark:text-gray-400">{endWords(statement)}</span>
          </p>
          {statement.text !== null && (
            <p className="max-h-28 overflow-y-auto font-mono text-xs leading-relaxed break-words text-gray-700 dark:text-gray-300">
              {statement.text}
            </p>
          )}
        </div>
      ))}
    </div>
  ));
}
