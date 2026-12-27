import { AtisSource, WeatherInformationType, WeatherSource } from "~/features/airport/model/airport.model";

export function translateWeatherSource(source: WeatherSource): string {
  switch (source) {
    case WeatherSource.AviationWeatherGov:
      return "AviationWeather";
    case WeatherSource.SayIntentions:
      return "SayIntentions AI";
    case WeatherSource.Vatsim:
      return "VATSIM";
    case WeatherSource.FaaDatis:
      return "FAA D-ATIS";
    case WeatherSource.AtisGuru:
      return "atis.guru";
  }
}

export function translateAtisSource(source: AtisSource): string {
  switch (source) {
    case AtisSource.SayIntentions:
      return "SayIntentions AI";
    case AtisSource.Real:
      return "Real";
  }
}

export function translateWeatherInformationType(informationType: WeatherInformationType): string {
  switch (informationType) {
    case WeatherInformationType.Atis:
      return "ATIS";
    case WeatherInformationType.AtisArrival:
      return "Arrival ATIS";
    case WeatherInformationType.AtisDeparture:
      return "Departure ATIS";
    case WeatherInformationType.Metar:
      return "METAR";
    case WeatherInformationType.Taf:
      return "TAF";
  }
}
