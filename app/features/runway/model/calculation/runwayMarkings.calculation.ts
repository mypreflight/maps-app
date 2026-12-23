import { SurfaceType } from "~/features/runway/model/runway.model";
import type { Point, Ring, RunwayPlate } from "~/features/runway/model/runwayMarkings.model";
import type { RunwayRibbon } from "~/features/runway/model/runwayPairs.model";
import { initialBearing, pointAtDistance } from "~/shared/lib/greatCircle";

const EDGE_MARGIN_M = 3;

const THRESHOLD_BAR_INSET_M = 6;

const THRESHOLD_BAR_LENGTH_M = 30;

const CENTERLINE_CLEARANCE_M = 18;

const AIMING_POINT_START_M = 311;

const AIMING_POINT_LENGTH_M = 45;

const AIMING_POINT_MIN_RUNWAY_M = 1200;

const TOUCHDOWN_BAR_LENGTH_M = 22.5;

const TOUCHDOWN_BAR_WIDTH_M = 1.8;

const TOUCHDOWN_BAR_SPACING_M = 1.5;

const TOUCHDOWN_ZONE: TouchdownGroup[] = [
  { start: 152, bars: 3 },
  { start: 457, bars: 2 },
  { start: 610, bars: 2 },
  { start: 762, bars: 1 },
  { start: 914, bars: 1 },
];

const MIDPOINT_CLEARANCE_M = 60;

const DISPLACED_BAR_WIDTH_M = 3;

const CHEVRON_STRIPE_M = 1.5;

const CHEVRON_SPACING_M = 30;

const CHEVRON_CLEARANCE_M = 4;

const MIN_CHEVRON_DEPTH_M = 3;

const UNPAVED = new Set([SurfaceType.Grass, SurfaceType.Gravel]);

const DESIGNATOR_INSET_M = 75;

type TouchdownGroup = {
  start: number;
  bars: number;
};

function shift(point: Point, bearing: number, distance: number): Point {
  if (distance === 0) return point;
  return pointAtDistance(point, ((bearing % 360) + 360) % 360, distance);
}

function place(origin: Point, bearing: number, along: number, across: number): Point {
  const forward = shift(origin, bearing, along);
  return shift(forward, bearing + (across >= 0 ? 90 : 270), Math.abs(across));
}

function paintedBar(
  origin: Point,
  bearing: number,
  along: number,
  across: number,
  length: number,
  width: number,
): Ring {
  const center = place(origin, bearing, along, across);
  const nose = shift(center, bearing, length / 2);
  const tail = shift(center, bearing + 180, length / 2);
  return [
    shift(nose, bearing + 90, width / 2),
    shift(nose, bearing + 270, width / 2),
    shift(tail, bearing + 270, width / 2),
    shift(tail, bearing + 90, width / 2),
  ];
}

function thresholdBarCount(width: number): number {
  if (width < 20.5) return 4;
  if (width < 26.5) return 6;
  if (width < 37.5) return 8;
  if (width < 52.5) return 12;
  return 16;
}

function thresholdBarSpan(width: number): number {
  return Math.max(width - EDGE_MARGIN_M * 2, width * 0.6);
}

export function thresholdBarWidth(width: number): number {
  return thresholdBarSpan(width) / (thresholdBarCount(width) * 2);
}

function thresholdBars(threshold: Point, inbound: number, width: number): Ring[] {
  const perSide = thresholdBarCount(width) / 2;
  const unit = thresholdBarWidth(width);
  const along = THRESHOLD_BAR_INSET_M + THRESHOLD_BAR_LENGTH_M / 2;

  return [-1, 1].flatMap((side) =>
    Array.from({ length: perSide }, (_, index) =>
      paintedBar(threshold, inbound, along, side * (1.5 + index * 2) * unit, THRESHOLD_BAR_LENGTH_M, unit),
    ),
  );
}

function markingInnerEdge(width: number): number {
  return Math.min(11, width * 0.2);
}

function aimingPointWidth(width: number): number {
  return Math.min(9, width * 0.2);
}

function touchdownBarWidth(width: number): number {
  return Math.min(TOUCHDOWN_BAR_WIDTH_M, width * 0.04);
}

function aimingPoints(threshold: Point, inbound: number, width: number): Ring[] {
  const pointWidth = aimingPointWidth(width);
  const across = markingInnerEdge(width) + pointWidth / 2;
  const along = AIMING_POINT_START_M + AIMING_POINT_LENGTH_M / 2;

  return [-across, across].map((offset) =>
    paintedBar(threshold, inbound, along, offset, AIMING_POINT_LENGTH_M, pointWidth),
  );
}

function touchdownZone(threshold: Point, inbound: number, width: number, reach: number): Ring[] {
  const barWidth = touchdownBarWidth(width);
  const spacing = Math.min(TOUCHDOWN_BAR_SPACING_M, width * 0.033);
  const inner = markingInnerEdge(width);

  return TOUCHDOWN_ZONE.filter(({ start }) => start + TOUCHDOWN_BAR_LENGTH_M <= reach).flatMap(({ start, bars }) =>
    [-1, 1].flatMap((side) =>
      Array.from({ length: bars }, (_, index) =>
        paintedBar(
          threshold,
          inbound,
          start + TOUCHDOWN_BAR_LENGTH_M / 2,
          side * (inner + barWidth / 2 + index * (barWidth + spacing)),
          TOUCHDOWN_BAR_LENGTH_M,
          barWidth,
        ),
      ),
    ),
  );
}

function displacedBar(threshold: Point, inbound: number, width: number): Ring {
  return paintedBar(
    threshold,
    inbound,
    -DISPLACED_BAR_WIDTH_M / 2,
    0,
    DISPLACED_BAR_WIDTH_M,
    width - EDGE_MARGIN_M * 2,
  );
}

function displacedChevrons(pavementEnd: Point, inbound: number, displace: number, width: number): Ring[] {
  const start = CHEVRON_CLEARANCE_M;
  const end = displace - DISPLACED_BAR_WIDTH_M - CHEVRON_CLEARANCE_M;
  const reach = width / 2 - EDGE_MARGIN_M;
  const thickness = CHEVRON_STRIPE_M * Math.SQRT2;
  const depth = Math.min(reach, end - start - thickness);
  if (depth < MIN_CHEVRON_DEPTH_M) return [];

  const count = Math.floor((end - start - thickness - depth) / CHEVRON_SPACING_M) + 1;

  return Array.from({ length: count }, (_, index) => {
    const apex = end - index * CHEVRON_SPACING_M;
    return [
      place(pavementEnd, inbound, apex, 0),
      place(pavementEnd, inbound, apex - depth, reach),
      place(pavementEnd, inbound, apex - depth - thickness, reach),
      place(pavementEnd, inbound, apex - thickness, 0),
      place(pavementEnd, inbound, apex - depth - thickness, -reach),
      place(pavementEnd, inbound, apex - depth, -reach),
    ];
  });
}

export function uprightRotation(from: Point, to: Point): number {
  const meanLatitude = (((from[0] + to[0]) / 2) * Math.PI) / 180;
  const dx = (to[1] - from[1]) * Math.cos(meanLatitude);
  const dy = -(to[0] - from[0]);
  let degrees = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (degrees > 90) degrees -= 180;
  if (degrees < -90) degrees += 180;
  return degrees;
}

export function computeRunwayPlate(ribbon: RunwayRibbon): RunwayPlate {
  const [head, tail] = ribbon.centerline;
  const bearing = initialBearing(head[0], head[1], tail[0], tail[1]);
  const { width } = ribbon;
  const { length, surfaceType } = ribbon.ends[0];
  const painted = !UNPAVED.has(surfaceType);
  const thresholdSpan = length - (ribbon.ends[0].displace ?? 0) - (ribbon.ends[1]?.displace ?? 0);
  const reach = (ribbon.ends[1] === undefined ? thresholdSpan : thresholdSpan / 2) - MIDPOINT_CLEARANCE_M;

  const pavementEnds = [
    { point: head, inbound: bearing, runway: ribbon.ends[0] },
    { point: tail, inbound: bearing + 180, runway: ribbon.ends[1] },
  ];

  const plate: RunwayPlate = {
    thresholds: [],
    thresholdBars: [],
    touchdownBars: [],
    aimingPoints: [],
    displacedBars: [],
    chevrons: [],
    sizes: {
      thresholdStripeLength: THRESHOLD_BAR_LENGTH_M,
      aimingPoint: aimingPointWidth(width),
      displacedBar: DISPLACED_BAR_WIDTH_M,
    },
    paintedCenterline: null,
  };
  const centerlineEnds: Point[] = [];

  for (const { point, inbound, runway } of pavementEnds) {
    const displace = runway?.displace ?? 0;
    const position = shift(point, inbound, displace);

    if (runway) {
      plate.thresholds.push({
        id: runway.id,
        designator: runway.designator,
        position,
        designatorPosition: shift(position, inbound, DESIGNATOR_INSET_M),
        inbound: ((inbound % 360) + 360) % 360,
        outbound: (((inbound + 180) % 360) + 360) % 360,
      });
    }

    centerlineEnds.push(
      shift(position, inbound, THRESHOLD_BAR_INSET_M + THRESHOLD_BAR_LENGTH_M + CENTERLINE_CLEARANCE_M),
    );

    if (!painted || runway === undefined) {
      continue;
    }

    plate.thresholdBars.push(...thresholdBars(position, inbound, width));
    if (displace > DISPLACED_BAR_WIDTH_M) {
      plate.displacedBars.push(displacedBar(position, inbound, width));
      plate.chevrons.push(...displacedChevrons(point, inbound, displace, width));
    }
    if (length >= AIMING_POINT_MIN_RUNWAY_M) {
      if (AIMING_POINT_START_M + AIMING_POINT_LENGTH_M <= reach) {
        plate.aimingPoints.push(...aimingPoints(position, inbound, width));
      }
      plate.touchdownBars.push(...touchdownZone(position, inbound, width, reach));
    }
  }

  const [centerlineHead, centerlineTail] = centerlineEnds;
  if (painted && thresholdSpan > (THRESHOLD_BAR_INSET_M + THRESHOLD_BAR_LENGTH_M + CENTERLINE_CLEARANCE_M) * 2) {
    plate.paintedCenterline = [centerlineHead, centerlineTail];
  }

  return plate;
}
