import type { IconType } from "react-icons";
import { LuBadgeCheck, LuSparkles } from "react-icons/lu";
import { AtisSource, WeatherSource } from "~/features/airport/model/airport.model";
import { resolveWeatherSource } from "~/features/airport/model/calculation/airport.calculation";
import { atisSourceProvider, resolveAtisSource } from "~/features/airport/model/mapper/airport.mapper";
import type { Account, SourceSetting } from "~/features/auth/model/auth.model";

type Realism = {
  label: string;
  icon: IconType;
  isReal: boolean;
};

export type SourceOption = {
  source: WeatherSource;
  name: string;
  description: string;
  realism: Realism;
};

type SourceSettingCopy = {
  title: string;
  options: SourceOption[];
  chosen: (user: Account | null) => WeatherSource;
};

const REAL_LIFE: Realism = { label: "Real life", icon: LuBadgeCheck, isReal: true };
const REALISTIC: Realism = { label: "Realistic", icon: LuSparkles, isReal: false };

export const SOURCE_SETTINGS: Record<SourceSetting, SourceSettingCopy> = {
  defaultWeatherSource: {
    title: "Weather source",
    options: [
      {
        source: WeatherSource.AviationWeatherGov,
        name: "AviationWeather",
        description: "The METAR and TAF of real airports worldwide, collected by the US National Weather Service.",
        realism: REAL_LIFE,
      },
      {
        source: WeatherSource.SayIntentions,
        name: "SayIntentions AI",
        description: "The METAR and TAF its AI controllers use. Close to real life, but not the same.",
        realism: REALISTIC,
      },
    ],
    chosen: (user) => resolveWeatherSource(user?.defaultWeatherSource),
  },
  defaultAtisSource: {
    title: "ATIS source",
    options: [
      {
        source: atisSourceProvider(AtisSource.Real),
        name: "atis.guru and FAA",
        description:
          "The digital ATIS real crews get: the FAA’s in the US, atis.guru’s worldwide. The newer one shows.",
        realism: REAL_LIFE,
      },
      {
        source: atisSourceProvider(AtisSource.SayIntentions),
        name: "SayIntentions AI",
        description: "The ATIS its AI controllers read out. Close to real life, but not the same.",
        realism: REALISTIC,
      },
    ],
    chosen: (user) => atisSourceProvider(resolveAtisSource(user?.defaultAtisSource)),
  },
};
