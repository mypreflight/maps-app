import { SceneFrame } from "~/features/airport/components/Panel/Scene/SceneFrame";
import { Cloud, Terminal, Tower } from "~/features/airport/components/Panel/Scene/sceneParts";

const CENTRELINE = [6, 44, 82, 120, 158, 196, 234, 272, 310, 348, 386];

function Jet() {
  return (
    <g transform="translate(214 24) rotate(-7) scale(0.78)">
      <path d="M2 9 0 0h5l6 7Z" className="scene-tail" />
      <path
        d="M2 8.5C10 6 38 5.5 47 7c4 .7 6.5 2.2 6.5 3.5 0 1.5-4 2.5-9 2.5H14C8 13 4 11 2 8.5Z"
        className="scene-jet"
      />
      <path d="M46.5 8.2H50l1.5 1.3h-5Z" className="scene-wall" />
      <path d="M12 9.5h30" strokeWidth="1.1" strokeDasharray="1.2 1.6" className="scene-wall-line" />
      <path d="M31 10.5 18 18h-4l8-7.5Z" className="scene-wall" />
      <path d="M23.5 15H30v2.6h-6.5q-1.5-1.3 0-2.6Z" className="scene-jet" />
      <path d="M9 9.5 2 11.5H0l4-3Z" className="scene-wall" />
    </g>
  );
}

function Windsock() {
  return (
    <g transform="translate(286 16) scale(0.92)">
      <path d="M58 84V17M52 84h12" strokeWidth="2.4" strokeLinecap="round" className="scene-pole" />
      <path d="m58 22 5-1m-5 19 5 1" strokeWidth="1.4" className="scene-pole" />
      <path
        d="m63 21 11.4 1.4L74 41.3 63 41ZM85.8 24.4l11.4 2.8L96 42.9 85 42ZM108.6 30.8 120 35l-2 10.5-11-1.5Z"
        className="scene-sock"
      />
      <path d="m74.4 22.4 11.4 2L85 42l-11-.7ZM97.2 27.2l11.4 3.6L107 44l-11-1.1Z" className="scene-sock-pale" />
      <ellipse cx="63" cy="31" rx="2.6" ry="10" strokeWidth="1.6" className="scene-sock-mouth" />
    </g>
  );
}

/** A jet coming in over the airport, with the windsock standing straight out. */
export function WeatherScene() {
  return (
    <SceneFrame>
      <Cloud x={204} y={58} size={0.62} />
      <Cloud x={262} y={6} size={0.95} />
      <Cloud x={352} y={48} size={0.9} />
      <path d="M0 100C60 92 120 97 190 84c50-9 110-8 210-2v30H0Z" className="scene-hill-far" />
      <Terminal x={222} ground={90} width={72} />
      <Tower x={309} ground={90} height={40} />
      <path d="M0 98C90 90 230 86 400 90v22H0Z" className="scene-hill" />
      <path d="M0 103.5 400 98v14H0Z" className="scene-runway" />
      <path d="M0 104.5 400 99" className="scene-marking-line" />
      {CENTRELINE.map((x) => (
        <path key={x} d={`M${x} ${107.6 - x * 0.012}h20`} strokeWidth="1.6" className="scene-marking-line" />
      ))}
      <Jet />
      <path
        d="M398 20h-34m24-6h-20M212 52h-10"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeDasharray="1 4"
        className="scene-wind"
      />
      <Windsock />
    </SceneFrame>
  );
}
