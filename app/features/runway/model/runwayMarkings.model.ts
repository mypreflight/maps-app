export type Point = [number, number];

export type Ring = Point[];

export type Segment = [Point, Point];

export type RunwayThreshold = {
  id: string;
  designator: string;
  position: Point;
  designatorPosition: Point;
  inbound: number;
  outbound: number;
};

export type RunwayMarkingSizes = {
  thresholdStripeLength: number;
  aimingPoint: number;
  displacedBar: number;
};

export type RunwayPlate = {
  thresholds: RunwayThreshold[];
  thresholdBars: Ring[];
  touchdownBars: Ring[];
  aimingPoints: Ring[];
  displacedBars: Ring[];
  chevrons: Ring[];
  sizes: RunwayMarkingSizes;
  paintedCenterline: Segment | null;
};
