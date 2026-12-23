import type { AirportMapAnswer, AirportMapRequest } from "~/features/airport-map/infra/airportMapMessages";
import { toAirportMap } from "~/features/airport-map/model/mapper/airportMap.mapper";

self.onmessage = ({ data }: MessageEvent<AirportMapRequest>) => {
  const { id, ground, records } = data;
  let answer: AirportMapAnswer;
  try {
    answer = { id, map: toAirportMap(ground, records) };
  } catch (error) {
    answer = { id, error: String(error) };
  }
  self.postMessage(answer);
};
