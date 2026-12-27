import { SceneFrame } from "~/features/airport/components/Panel/Scene/SceneFrame";
import { Cloud, Terminal, Tower } from "~/features/airport/components/Panel/Scene/sceneParts";

const CENTRELINE = [6, 44, 82, 120, 158, 196, 234, 272, 310, 348, 386];

/** The control tower, on the air. */
export function AtisScene() {
  return (
    <SceneFrame>
      <Cloud x={206} y={14} size={0.7} />
      <Cloud x={350} y={6} size={0.9} />
      <path d="M0 100C60 92 120 97 190 84c50-9 110-8 210-2v30H0Z" className="scene-hill-far" />
      <Terminal x={206} ground={92} width={64} />
      <g transform="translate(306 92) scale(1.45)">
        <Tower x={0} ground={0} height={42} />
      </g>
      <path
        d="M296 24a12 12 0 0 0 0 16m20-16a12 12 0 0 1 0 16M287 17a22 22 0 0 0 0 30m38-30a22 22 0 0 1 0 30"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
        className="scene-wind"
      />
      <path d="M0 98C90 90 230 86 400 90v22H0Z" className="scene-hill" />
      <path d="M0 103.5 400 98v14H0Z" className="scene-runway" />
      <path d="M0 104.5 400 99" className="scene-marking-line" />
      {CENTRELINE.map((x) => (
        <path key={x} d={`M${x} ${107.6 - x * 0.012}h20`} strokeWidth="1.6" className="scene-marking-line" />
      ))}
    </SceneFrame>
  );
}
