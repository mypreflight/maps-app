import { useMemo } from "react";
import { Polygon } from "react-leaflet";
import type { Terminal } from "~/features/terminal";
import { roundedLatLngPolygon } from "~/shared/lib/roundedPolygon";

type Props = {
  terminals: Terminal[];
};

const CORNER_FRACTION = 0.04;

export function TerminalPolygons({ terminals }: Props) {
  return (
    <>
      {terminals.map((t) => (
        <TerminalPolygon key={t.id} terminal={t} />
      ))}
    </>
  );
}

type TerminalPolygonProps = {
  terminal: Terminal;
};

function TerminalPolygon({ terminal }: TerminalPolygonProps) {
  const positions = useMemo(() => {
    if (!terminal.shape || terminal.shape.length < 3) return null;
    return roundedLatLngPolygon(terminal.shape, CORNER_FRACTION);
  }, [terminal.shape]);

  if (!positions) return null;

  return <Polygon positions={positions} className="terminal-polygon" pathOptions={{ weight: 1.25 }} />;
}
