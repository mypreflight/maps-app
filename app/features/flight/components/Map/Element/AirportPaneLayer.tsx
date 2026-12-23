import type { ReactNode } from "react";
import { Pane } from "react-leaflet";
import type { AirportPane } from "~/features/flight/components/Map/Element/airportPanes";

type Props = {
  pane: AirportPane;
  children: ReactNode;
};

export function AirportPaneLayer({ pane, children }: Props) {
  return (
    <Pane name={pane.name} style={{ zIndex: pane.zIndex }}>
      {children}
    </Pane>
  );
}
