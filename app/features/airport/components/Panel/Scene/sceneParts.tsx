type CloudProps = {
  x: number;
  y: number;
  size: number;
};

export function Cloud({ x, y, size }: CloudProps) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size})`}
      d="M8 24a8 8 0 0 1 1-16 13 13 0 0 1 24-3 11 11 0 0 1 18 7 6.5 6.5 0 0 1 1 12Z"
      className="scene-cloud"
    />
  );
}

type TowerProps = {
  x: number;
  ground: number;
  height: number;
};

export function Tower({ x, ground, height }: TowerProps) {
  const top = ground - height;
  return (
    <>
      <path d={`M${x - 3} ${ground}V${top + 9}h6V${ground}Z`} className="scene-wall" />
      <path d={`M${x - 8} ${top + 1}h16l-3 9h-10Z`} className="scene-wall-dim" />
      <path d={`M${x - 6.6} ${top + 3}h13.2l-1.2 4h-10.8Z`} className="scene-window" />
      <path d={`M${x - 6} ${top + 1}l1-2.5h10l1 2.5Z`} className="scene-wall" />
      <path d={`M${x} ${top - 1.5}v-6`} className="scene-wall-line" />
    </>
  );
}

type TerminalProps = {
  x: number;
  ground: number;
  width: number;
};

const WINDOW_STEP = 8;

export function Terminal({ x, ground, width }: TerminalProps) {
  const windows = Array.from({ length: Math.floor((width - 10) / WINDOW_STEP) }, (_, index) => ({
    x: x + 6 + index * WINDOW_STEP,
    isLit: index % 4 !== 2,
  }));
  return (
    <>
      <path d={`M${x} ${ground}v-13q${width / 2} -7 ${width} 0v13Z`} className="scene-wall-dim" />
      <path
        d={`M${x - 2} ${ground - 13}q${width / 2 + 2} -8 ${width + 4} 0`}
        strokeWidth="2"
        strokeLinecap="round"
        className="scene-wall-line"
      />
      {windows.map((pane) => (
        <rect
          key={pane.x}
          x={pane.x}
          y={ground - 10}
          width="5"
          height="4"
          rx="0.6"
          className={pane.isLit ? "scene-window" : "scene-wall"}
        />
      ))}
      <path d={`M${x} ${ground - 3}h${width}`} className="scene-wall-line" />
    </>
  );
}
