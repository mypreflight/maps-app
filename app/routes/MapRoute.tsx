import { useParams } from "react-router";
import { AirportMapPage } from "~/features/airport/components/AirportMapPage";

export default function MapRoute() {
  const { icaoCode } = useParams();

  return <AirportMapPage code={icaoCode ?? null} />;
}
