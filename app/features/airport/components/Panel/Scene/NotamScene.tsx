import { SceneFrame } from "~/features/airport/components/Panel/Scene/SceneFrame";
import { Cloud, Terminal, Tower } from "~/features/airport/components/Panel/Scene/sceneParts";

type EdgeLight = {
  x: number;
  y: number;
  r: number;
};

/** The left edge, nearer ones larger. The right edge mirrors it about the centreline. */
const EDGE_LIGHTS: EdgeLight[] = [
  { x: 59.5, y: 44, r: 0.8 },
  { x: 51.3, y: 54, r: 1.1 },
  { x: 39.8, y: 68, r: 1.5 },
  { x: 25.1, y: 86, r: 2 },
];
const CENTRE = 82;

function ClosedRunway() {
  return (
    <g transform="translate(219 0) scale(1.12)">
      <path d="M69.4 34h25.2L142 100H22Z" className="scene-runway" />
      <path
        d="M81.2 36h1.6l.1 2h-1.8ZM81 40h2l.1 3h-2.2ZM37 91h7.5l-4 8h-8.3ZM49.9 91h7.5l-2.7 8h-8.3ZM62.7 91h7.5L69 99h-8.3ZM93.8 91h7.5l2 8H95ZM106.6 91h7.5l3.5 8h-8.3ZM119.5 91h7.5l4.8 8h-8.3Z"
        className="scene-marking"
      />
      <path d="M63.9 48h10.9L122 86h-20ZM100.1 48H89.2L42 86h20Z" className="scene-cross" />
      {EDGE_LIGHTS.map(({ x, y, r }) => (
        <g key={y} className="scene-light">
          <circle cx={x} cy={y} r={r} />
          <circle cx={2 * CENTRE - x} cy={y} r={r} />
        </g>
      ))}
    </g>
  );
}

/** A runway with the yellow cross that marks it closed. */
export function NotamScene() {
  return (
    <SceneFrame>
      <Cloud x={214} y={8} size={0.8} />
      <Cloud x={346} y={4} size={0.95} />
      <path d="M120 96C170 62 210 34 270 33c50-1 90-1 130 4v75H120Z" className="scene-hill-far" />
      <Terminal x={340} ground={44} width={54} />
      <Tower x={256} ground={44} height={30} />
      <path d="M0 112C30 98 130 92 178 70c40-20 70-27 130-28 40 0 70 1 92 4v66Z" className="scene-hill" />
      <path d="m352 66 48 8v14l-40-9Z" className="scene-taxiway" />
      <ClosedRunway />
    </SceneFrame>
  );
}
