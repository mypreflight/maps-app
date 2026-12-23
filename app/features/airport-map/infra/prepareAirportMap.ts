import type { AirportMapAnswer, AirportMapRequest } from "~/features/airport-map/infra/airportMapMessages";
import type { AirportMap, AirportRecords } from "~/features/airport-map/model/airportMap.model";
import type { GroundDetail } from "~/features/ground-detail/model/groundDetail.model";

type Waiting = {
  resolve: (map: AirportMap) => void;
  reject: (error: Error) => void;
};

const waiting = new Map<number, Waiting>();
let worker: Worker | null = null;
let lastId = 0;

function startWorker(): Worker {
  const started = new Worker(new URL("./airportMap.worker.ts", import.meta.url), { type: "module" });
  started.onmessage = ({ data }: MessageEvent<AirportMapAnswer>) => {
    const request = waiting.get(data.id);
    waiting.delete(data.id);
    if ("map" in data) request?.resolve(data.map);
    else request?.reject(new Error(data.error));
  };
  started.onerror = () => {
    for (const { reject } of waiting.values()) reject(new Error("The airport map worker failed"));
    waiting.clear();
    started.terminate();
    worker = null;
  };
  return started;
}

export function prepareAirportMap(
  ground: GroundDetail,
  { runways, terminals, parkingPositions, gates }: AirportRecords,
): Promise<AirportMap> {
  return new Promise((resolve, reject) => {
    worker ??= startWorker();
    const request: AirportMapRequest = {
      id: ++lastId,
      ground,
      records: { runways, terminals, parkingPositions, gates },
    };
    waiting.set(request.id, { resolve, reject });
    worker.postMessage(request);
  });
}
