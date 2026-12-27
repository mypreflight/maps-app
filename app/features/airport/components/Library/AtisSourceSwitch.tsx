import { AtisSourceLabel } from "~/features/airport/components/Library/AtisSourceLabel";
import { SourceSwitch, type SourceSwitchTone } from "~/features/airport/components/Library/SourceSwitch";
import type { AtisSource } from "~/features/airport/model/airport.model";

type Props = {
  sources: AtisSource[];
  selected: AtisSource;
  onSelect: (source: AtisSource) => void;
  tone?: SourceSwitchTone;
};

export function AtisSourceSwitch({ sources, selected, onSelect, tone }: Props) {
  return (
    <SourceSwitch
      label="ATIS source"
      sources={sources}
      selected={selected}
      onSelect={onSelect}
      tone={tone}
      renderSource={(source) => <AtisSourceLabel source={source} />}
    />
  );
}
