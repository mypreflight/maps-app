/** The colours of the splash, the icons and the preview pictures: MyPreflight Map, made simpler. */
export const colours = {
  light: {
    land: "#dfe5e4",
    airport: "#eef1f5",
    apron: "#d3deea",
    terminal: "#5f7b90",
    taxiway: "#8fa9b9",
    runway: "#2f3338",
    paint: "#ffffff",
    badge: "#a61b22",
  },
};

const metresPerDegree = 111_320;
/** Runways and taxiways are drawn wider than they are, so the airport still reads on a phone. */
const narrowest = { runway: 9, taxiway: 2.4 };
const widening = { runway: 1.9, taxiway: 1.15 };
const taxiwayWidth = 23;
/** The widest paved runway. Grass strips are wider, and would cover the airport. */
const widestRunway = 60;
const badge = { height: 28, padding: 9, font: 18, gap: 6 };

const round = (value) => Math.round(value * 10) / 10;

function reciprocal(designator) {
  const number = ((Number.parseInt(designator, 10) + 17) % 36) + 1;
  const side = { L: "R", R: "L", C: "C" }[designator.at(-1)] ?? "";
  return `${String(number).padStart(2, "0")}${side}`;
}

const toPair = ({ longitude, latitude }) => [longitude, latitude];

/** Where a runway ends when only its start is stored, as at Frankfurt, where nobody lands on 36. */
function farEnd({ coordinates, trueHeading, length }) {
  const heading = (trueHeading * Math.PI) / 180;
  const latitude = coordinates.latitude + (length * Math.cos(heading)) / metresPerDegree;
  const eastwards = metresPerDegree * Math.cos((coordinates.latitude * Math.PI) / 180);
  return [coordinates.longitude + (length * Math.sin(heading)) / eastwards, latitude];
}

/** Each runway once, with its two ends. An end that isn't stored has no designator. */
function runwayStrips(runways) {
  const byDesignator = new Map(runways.map((runway) => [runway.designator, runway]));
  return runways.flatMap((runway) => {
    const other = byDesignator.get(reciprocal(runway.designator));
    if (other !== undefined && runway.designator > other.designator) return [];
    return {
      width: Math.min(runway.width ?? 45, widestRunway),
      ends: [
        { designator: runway.designator, at: toPair(runway.coordinates) },
        { designator: other?.designator, at: other === undefined ? farEnd(runway) : toPair(other.coordinates) },
      ],
    };
  });
}

/** Places the airport in the box, north up, as large as its runways and aprons allow. */
function projection(points, latitude, box) {
  const kx = metresPerDegree * Math.cos((latitude * Math.PI) / 180);
  const xs = points.map(([longitude]) => longitude * kx);
  const ys = points.map(([, degrees]) => -degrees * metresPerDegree);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min(box.width / Math.max(right - left, 1), box.height / Math.max(bottom - top, 1));
  const x = box.x + box.width / 2 - ((left + right) / 2) * scale;
  const y = box.y + box.height / 2 - ((top + bottom) / 2) * scale;
  return { scale, place: ([longitude, degrees]) => [longitude * kx * scale + x, -degrees * metresPerDegree * scale + y] };
}

function lineOf(points, place) {
  const kept = [];
  for (const [index, point] of points.map(place).entries()) {
    const last = kept.at(-1);
    if (last === undefined || index === points.length - 1 || Math.hypot(point[0] - last[0], point[1] - last[1]) > 0.7) {
      kept.push(point);
    }
  }
  return `M${kept.map(([x, y]) => `${round(x)} ${round(y)}`).join("L")}`;
}

/** The four corners of a runway number, with a little room around it. */
function cornersOf({ x, y, width, angle }) {
  const [across, along] = [width / 2 + 2, badge.height / 2 + 2];
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [[-across, -along], [across, -along], [across, along], [-across, along]].map(([a, b]) => [
    x + a * cos - b * sin,
    y + a * sin + b * cos,
  ]);
}

function overlaps(one, other) {
  const [corners, others] = [cornersOf(one), cornersOf(other)];
  return [one.angle, one.angle + Math.PI / 2, other.angle, other.angle + Math.PI / 2].every((angle) => {
    const along = ([x, y]) => x * Math.cos(angle) + y * Math.sin(angle);
    const [mine, theirs] = [corners.map(along), others.map(along)];
    return Math.max(...mine) > Math.min(...theirs) && Math.max(...theirs) > Math.min(...mine);
  });
}

/** The runway numbers, moved a little outwards or onto their runway where they would cover another. */
function placeBadges(strips, place) {
  const placed = [];
  for (const { ends } of strips) {
    const points = ends.map(({ at }) => place(at));
    for (const [index, { designator }] of ends.entries()) {
      if (designator === undefined) continue;
      const [end, other] = [points[index], points[1 - index]];
      const length = Math.hypot(end[0] - other[0], end[1] - other[1]) || 1;
      const [dx, dy] = [(end[0] - other[0]) / length, (end[1] - other[1]) / length];
      const turn = Math.atan2(dy, dx) - Math.PI / 2;
      const angle = Math.cos(turn) < -0.001 ? turn + Math.PI : turn;
      const width = designator.length * badge.font * 0.6 + badge.padding * 2;
      const beside = badge.height / 2 + badge.gap;
      const spots = [beside, beside + badge.height * 0.6, -badge.height * 0.6, -badge.height * 1.4, -badge.height * 2.2]
        .map((distance) => ({ designator, x: end[0] + dx * distance, y: end[1] + dy * distance, width, angle }));
      const free = spots.find((spot) => !placed.some((one) => overlaps(one, spot)));
      if (free !== undefined) placed.push(free);
    }
  }
  return placed;
}

/** The airport as one flat drawing, in the shapes and colours of the splash. */
export function drawAirport({ airport, runways, terminals, ground }, box, colour = colours.light) {
  const strips = runwayStrips(runways);
  if (strips.length === 0) throw new Error("No runway to draw.");
  const aprons = ground.aprons.flatMap(({ outlines }) => outlines);
  const runwayEnds = strips.flatMap(({ ends }) => ends.map(({ at }) => at));
  const { scale, place } = projection([...runwayEnds, ...aprons.flat()], airport.location.latitude, box);
  const area = (outlines) => outlines.map((points) => `${lineOf(points, place)}Z`).join("");
  const taxiways = ground.taxiways.filter(({ inUse }) => inUse).map(({ path }) => lineOf(path, place));
  const terminalShapes = terminals.filter(({ shape }) => shape?.length > 2).map(({ shape }) => shape.map(toPair));
  const outline = (airport.shape ?? []).map(toPair);

  const lines = strips.map((strip) => {
    const width = Math.max(strip.width * scale * widening.runway, narrowest.runway);
    const d = lineOf(strip.ends.map(({ at }) => at), place);
    const paint = `stroke="${colour.paint}" stroke-width="${round(Math.max(width * 0.09, 1))}" stroke-dasharray="${round(width * 0.9)} ${round(width * 0.7)}"`;
    return [`<path d="${d}" stroke="${colour.runway}" stroke-width="${round(width)}"/>`, `<path d="${d}" ${paint}/>`];
  });
  const badges = placeBadges(strips, place).map(
    ({ designator, x, y, width, angle }) =>
      `<g transform="translate(${round(x)} ${round(y)}) rotate(${round((angle * 180) / Math.PI)})"><rect x="${round(-width / 2)}" y="${-badge.height / 2}" width="${round(width)}" height="${badge.height}" rx="${badge.height / 2}" fill="${colour.badge}" stroke="${colour.paint}" stroke-width="2.5"/><text y="${badge.font * 0.36}" text-anchor="middle" font-family="Roboto Mono, monospace" font-weight="700" font-size="${badge.font}" fill="${colour.paint}">${designator}</text></g>`,
  );

  return [
    outline.length > 2 ? `<path d="${area([outline])}" fill="${colour.airport}" stroke="${colour.airport}" stroke-width="14" stroke-linejoin="round"/>` : "",
    `<path d="${area(aprons)}" fill="${colour.apron}"/>`,
    `<path d="${taxiways.join("")}" fill="none" stroke="${colour.taxiway}" stroke-width="${round(Math.max(taxiwayWidth * scale * widening.taxiway, narrowest.taxiway))}" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<path d="${area(terminalShapes)}" fill="${colour.terminal}"/>`,
    `<g fill="none">${lines.map(([strip]) => strip).join("")}${lines.map(([, paint]) => paint).join("")}</g>`,
    ...badges,
  ].join("");
}
