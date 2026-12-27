import { SourceSwitch, type SourceSwitchTone } from "~/features/airport/components/Library/SourceSwitch";
import { WeatherSourceLabel } from "~/features/airport/components/Library/WeatherSourceLabel";
import type { WeatherSource } from "~/features/airport/model/airport.model";
import { allWeatherSources } from "~/features/airport/model/calculation/airport.calculation";

type Props = {
  selected: WeatherSource;
  onSelect: (source: WeatherSource) => void;
  tone?: SourceSwitchTone;
};

export function WeatherSourceSwitch({ selected, onSelect, tone }: Props) {
  return (
    <SourceSwitch
      label="Weather source"
      sources={allWeatherSources()}
      selected={selected}
      onSelect={onSelect}
      tone={tone}
      renderSource={(source) => <WeatherSourceLabel source={source} />}
    />
  );
}
