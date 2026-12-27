import type { IconType } from "react-icons";
import { LuArrowDown, LuArrowLeft, LuArrowRight, LuArrowUp } from "react-icons/lu";
import type { AtisEnd, RunwayUse } from "~/features/airport/model/atis.model";
import type { Wind, WindComponents } from "~/features/airport/model/wind.model";
import { ChipFigure, ChipSeparator, ChipWord, StackedChip } from "~/shared/ui/Display/StackedChip";

type AtisTopProps = {
  letter: string | null;
};

function AtisTop({ letter }: AtisTopProps) {
  return (
    <>
      <span>ATIS</span>
      {letter !== null && (
        <span className="inline-flex size-3.5 shrink-0 items-center justify-center rounded-sm bg-gray-700 font-mono tracking-normal text-white dark:bg-gray-200 dark:text-gray-900">
          <span className="block [text-box:trim-both_cap_alphabetic]">{letter}</span>
        </span>
      )}
    </>
  );
}

function atisName(letter: string | null): string {
  return letter === null ? "ATIS" : `ATIS ${letter}`;
}

type AtisUseChipProps = {
  letter: string | null;
  use: RunwayUse;
};

export function AtisUseChip({ letter, use }: AtisUseChipProps) {
  if (!use.arrival && !use.departure) {
    return null;
  }

  const uses = [use.arrival && "arrival", use.departure && "departure"].filter(Boolean).join(" and ");

  return (
    <StackedChip tone="success" top={<AtisTop letter={letter} />} spoken={`${atisName(letter)}: in use for ${uses}`}>
      {use.arrival && <ChipWord>Arr</ChipWord>}
      {use.arrival && use.departure && <ChipSeparator />}
      {use.departure && <ChipWord>Dep</ChipWord>}
    </StackedChip>
  );
}

type AtisElsewhereChipProps = {
  letter: string | null;
  end: AtisEnd;
  designators: string[];
};

export function AtisElsewhereChip({ letter, end, designators }: AtisElsewhereChipProps) {
  if (designators.length === 0) {
    return null;
  }

  return (
    <StackedChip
      tone="warning"
      top={<AtisTop letter={letter} />}
      spoken={`${atisName(letter)}: ${end} from ${designators.join(", ")}, not this runway`}
    >
      <ChipWord>{end === "departure" ? "Dep" : "Arr"}</ChipWord>
      <ChipFigure>{designators.join(" ")}</ChipFigure>
    </StackedChip>
  );
}

type KnotsProps = {
  value: number;
};

function Knots({ value }: KnotsProps) {
  return (
    <span className="[text-box:trim-both_cap_alphabetic]">
      <ChipFigure>{value}</ChipFigure>
      <span className="font-medium">kt</span>
    </span>
  );
}

type ComponentProps = {
  icon: IconType | null;
  value: number;
};

function Component({ icon: Icon, value }: ComponentProps) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {Icon !== null && <Icon className="size-3 shrink-0" strokeWidth={2.5} />}
      <Knots value={Math.abs(value)} />
    </span>
  );
}

function alongIcon(along: number): IconType | null {
  return along > 0 ? LuArrowDown : along < 0 ? LuArrowUp : null;
}

function acrossIcon(across: number): IconType | null {
  return across > 0 ? LuArrowLeft : across < 0 ? LuArrowRight : null;
}

function spokenWind(wind: Wind, components: WindComponents | null): string {
  if (wind.speed === 0) {
    return "Wind calm";
  }

  if (components === null) {
    return `Wind variable, ${wind.speed} knots`;
  }

  const along = components.along < 0 ? `tailwind ${-components.along}` : `headwind ${components.along}`;
  const across =
    components.across === 0
      ? "no crosswind"
      : `crosswind ${Math.abs(components.across)} from the ${components.across > 0 ? "right" : "left"}`;

  return `Wind: ${along} knots, ${across}`;
}

type WindChipProps = {
  wind: Wind;
  components: WindComponents | null;
};

export function WindChip({ wind, components }: WindChipProps) {
  const tailwind = components !== null && components.along < 0;

  return (
    <StackedChip tone={tailwind ? "warning" : "neutral"} top={<span>Wind</span>} spoken={spokenWind(wind, components)}>
      {wind.speed === 0 ? (
        <span>Calm</span>
      ) : components === null ? (
        <span>
          VRB <Knots value={wind.speed} />
        </span>
      ) : (
        <>
          <Component icon={alongIcon(components.along)} value={components.along} />
          <ChipSeparator />
          <Component icon={acrossIcon(components.across)} value={components.across} />
        </>
      )}
    </StackedChip>
  );
}
