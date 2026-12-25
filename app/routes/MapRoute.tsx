import { useParams } from "react-router";
import { AirportMapPage } from "~/features/airport/components/AirportMapPage.client";
import { BuiltPage } from "~/features/airport/components/BuiltPage";
import { loadAirportPage } from "~/features/airport/infra/airportPage.server";
import type { AirportPageData } from "~/features/airport/model/airportPage.model";
import { airportHead, siteHead, unnamedHead } from "~/features/airport/model/mapper/airportHead.mapper";
import { useIsRunning } from "~/shared/hooks/useIsRunning";
import type { Route } from "./+types/MapRoute";

export async function loader({ params }: Route.LoaderArgs): Promise<AirportPageData | null> {
  return import.meta.env.DEV ? null : loadAirportPage(params.icaoCode ?? null);
}

/** Once the site runs, the map loads its own airports, so moving between them asks for no built data. */
export async function clientLoader(): Promise<AirportPageData | null> {
  return null;
}

export const meta: Route.MetaFunction = ({ loaderData, params }) => {
  const facts = loaderData?.facts ?? null;
  if (facts !== null) return airportHead(facts);
  return params.icaoCode === undefined ? siteHead() : unnamedHead(params.icaoCode);
};

export default function MapRoute({ loaderData }: Route.ComponentProps) {
  const { icaoCode } = useParams();
  const isRunning = useIsRunning();

  if (!isRunning) return <BuiltPage data={loaderData} />;
  return <AirportMapPage code={icaoCode ?? null} builtAirport={loaderData?.facts?.airport} />;
}
