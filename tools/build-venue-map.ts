/**
 * Builds the illustrated venue map (src/ui/assets/venue-map.svg) from OpenStreetMap data.
 *
 *   bun tools/build-venue-map.ts            fetch the area from the Overpass API
 *   bun tools/build-venue-map.ts area.json  use a saved Overpass JSON response
 *
 * The output is a plain SVG in the site's palette, about one kilometre square, with the Venue's
 * building at its exact centre, so a page can centre it with `preserveAspectRatio="xMidYMid
 * slice"` at any screen shape. One SVG unit is one metre. The page shows the map with no request to
 * any map service. Map data © OpenStreetMap contributors, ODbL: the page must show that credit.
 */

const VENUE_WAY = 466467769;
/** Half the side of the mapped square, in metres. */
const HALF = 500;
/** The query box: a little larger than the map, so streets run off its edges. */
const BOX = { south: 47.4566, west: 18.958, north: 47.4656, east: 18.9712 };
const OUTPUT = new URL("../src/ui/assets/venue-map.svg", import.meta.url);

interface OsmElement {
  type: "node" | "way";
  id: number;
  lat?: number;
  lon?: number;
  tags?: Record<string, string>;
  geometry?: { lat: number; lon: number }[];
}

type Point = [number, number];

const QUERY = `[out:json][timeout:60];(
way["highway"](${BOX.south},${BOX.west},${BOX.north},${BOX.east});
way["building"](${BOX.south},${BOX.west},${BOX.north},${BOX.east});
way["landuse"](${BOX.south},${BOX.west},${BOX.north},${BOX.east});
way["leisure"](${BOX.south},${BOX.west},${BOX.north},${BOX.east});
way["natural"](${BOX.south},${BOX.west},${BOX.north},${BOX.east});
node["highway"="bus_stop"](${BOX.south},${BOX.west},${BOX.north},${BOX.east});
way(${VENUE_WAY}););out geom tags;`;

async function load(): Promise<OsmElement[]> {
  const file = process.argv[2];
  if (file) return (await Bun.file(file).json()).elements;
  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "User-Agent": "csendut-static-build/1.0" },
    body: new URLSearchParams({ data: QUERY }),
  });
  if (!response.ok) throw new Error(`Overpass answered ${response.status}. Try again later.`);
  return (await response.json()).elements;
}

const elements = await load();
const venue = elements.find((element) => element.id === VENUE_WAY);
if (!venue?.geometry) throw new Error("The Venue's building is missing from the data.");

// Centre on the Venue's building, and project to metres (good enough at this scale).
const centre = venue.geometry.reduce(
  (sum, point) => ({ lat: sum.lat + point.lat, lon: sum.lon + point.lon }),
  { lat: 0, lon: 0 },
);
centre.lat /= venue.geometry.length;
centre.lon /= venue.geometry.length;
const metresPerLat = 111_195;
const metresPerLon = 111_320 * Math.cos((centre.lat * Math.PI) / 180);
const project = (lat: number, lon: number): Point => [
  Math.round((lon - centre.lon) * metresPerLon * 10) / 10,
  Math.round(-(lat - centre.lat) * metresPerLat * 10) / 10,
];

const line = (points: Point[]): string =>
  points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${Math.round(x)} ${Math.round(y)}`).join("");
const ring = (points: Point[]): string => `${line(points)}Z`;
const near = (points: Point[], margin = 40): boolean =>
  points.some(([x, y]) => Math.abs(x) < HALF + margin && Math.abs(y) < HALF + margin);
const length = (points: Point[]): number =>
  points.slice(1).reduce((sum, [x, y], i) => {
    const [px, py] = points[i] ?? [x, y];
    return sum + Math.hypot(x - px, y - py);
  }, 0);

/** Streets drawn on the map but left unnamed. */
const UNNAMED = new Set(["Bokréta köz"]);

/** Street classes, drawn widest first. Widths are in metres. */
const STREETS: { className: string; width: number; kinds: string[] }[] = [
  { className: "road-main", width: 13, kinds: ["primary", "secondary", "tertiary"] },
  {
    className: "road",
    width: 8,
    kinds: ["residential", "unclassified", "living_street", "pedestrian"],
  },
  { className: "road-minor", width: 4.5, kinds: ["service"] },
  { className: "road-path", width: 1.6, kinds: ["footway", "path", "steps", "cycleway", "track"] },
];
const GREEN = new Set([
  "park",
  "playground",
  "pitch",
  "nature_reserve",
  "cemetery",
  "heath",
  "grass",
  "garden",
  "wood",
  "scrub",
  "meadow",
  "religious",
]);

const streets = new Map<string, string[]>();
const greens: string[] = [];
const buildings: string[] = [];
const labelCandidates = new Map<string, Point[][]>();
const stops: Point[] = [];

for (const element of elements) {
  const tags = element.tags ?? {};
  if (element.type === "node") {
    if (element.lat !== undefined && element.lon !== undefined) {
      const point = project(element.lat, element.lon);
      if (near([point], 0)) stops.push(point);
    }
    continue;
  }
  if (!element.geometry || element.id === VENUE_WAY) continue;
  const points = element.geometry.map((p) => project(p.lat, p.lon));
  if (!near(points)) continue;

  if (tags.building) {
    buildings.push(ring(points));
  } else if (tags.highway) {
    const kind = STREETS.find((street) => street.kinds.includes(tags.highway ?? ""));
    if (!kind) continue;
    const list = streets.get(kind.className) ?? [];
    list.push(line(points));
    streets.set(kind.className, list);
    // Every stretch of a named street is a place its name could go.
    const name = tags.name;
    // A square named in the data on a stretch of the main road is not that road: the name belongs
    // to the square beside it, and on the road it would sit over the road's own name. The lane
    // round a square is a minor road, which is otherwise left unnamed, so a square may use it.
    const isSquare = / tér$/.test(name ?? "");
    if (
      name &&
      !UNNAMED.has(name) &&
      kind.className !== "road-path" &&
      (kind.className !== "road-minor" || isSquare) &&
      !(isSquare && kind.className === "road-main")
    ) {
      const stretches = labelCandidates.get(name) ?? [];
      stretches.push(points);
      labelCandidates.set(name, stretches);
    }
  } else if (GREEN.has(tags.leisure ?? tags.landuse ?? tags.natural ?? "")) {
    greens.push(ring(points));
  }
}

const venueShape = ring(venue.geometry.map((p) => project(p.lat, p.lon)));

/*
 * Street names along their streets, never upside down, all set the same way. Each name goes on the
 * stretch of its street nearest the Venue, not the middle of its longest one: the page shows the
 * map in a spotlight that fades with distance, so a name placed far out is lost. The Venue's own
 * street always gets one, shortened if its nearest stretch is brief.
 */
const ADDRESS_STREET = "Clementis László utca";
const LABEL_SIZE = 12;
const abbreviate = (name: string): string => name.replace(/ utca$/, " u.");
/** "Clementis László utca" as "Clementis L. u.": the shortest honest spelling. */
const initials = (name: string): string =>
  abbreviate(name).replace(/ (\p{Lu})\p{L}+(?= \p{L}+\.$)/u, " $1.");
/** How long a road stretch a name needs at a size, in metres. */
const room = (name: string, size: number): number => name.length * size * 0.52 + 16;

/**
 * OpenStreetMap cuts a street into many short ways, at every junction and wherever its kind
 * changes, so a name can only go on a street once its pieces are joined end to end. Pieces that
 * meet are joined, turned round where needed, until no two of them meet.
 */
function chain(pieces: Point[][]): Point[][] {
  const chains = pieces.map((piece) => [...piece]);
  const meets = (a: Point | undefined, b: Point | undefined): boolean =>
    !!a && !!b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.5;
  for (let joined = true; joined; ) {
    joined = false;
    for (let i = 0; i < chains.length && !joined; i++) {
      for (let k = i + 1; k < chains.length && !joined; k++) {
        const a = chains[i];
        const b = chains[k];
        if (!a || !b) continue;
        const [aFirst, aLast] = [a[0], a[a.length - 1]];
        const [bFirst, bLast] = [b[0], b[b.length - 1]];
        let merged: Point[] | null = null;
        if (meets(aLast, bFirst)) merged = [...a, ...b.slice(1)];
        else if (meets(aLast, bLast)) merged = [...a, ...[...b].reverse().slice(1)];
        else if (meets(aFirst, bLast)) merged = [...b, ...a.slice(1)];
        else if (meets(aFirst, bFirst)) merged = [...[...b].reverse(), ...a.slice(1)];
        if (merged) {
          chains[i] = merged;
          chains.splice(k, 1);
          joined = true;
        }
      }
    }
  }
  return chains;
}

/** The part of a line from `from` to `to` metres along it. */
function slice(points: Point[], from: number, to: number): Point[] {
  const out: Point[] = [];
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (!a || !b) continue;
    const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const start = Math.max(from, walked);
    const end = Math.min(to, walked + span);
    if (end > start && span > 0) {
      const at = (distance: number): Point => {
        const t = (distance - walked) / span;
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      };
      if (out.length === 0) out.push(at(start));
      out.push(at(end));
    }
    walked += span;
  }
  return out;
}

interface Placement {
  text: string;
  size: number;
  path: Point[];
  distance: number;
}

/**
 * Names keep this far from the Venue's own pin and name, in metres. A short lane beside the Venue
 * that finds no spot at that distance is let come a little closer, so it is not left unnamed.
 */
const CLEAR = [42, 22];
/** The Venue's own street runs right beside its building, so its name may come closer. */
const CLEAR_STREET = [28, 20];

/** How sharply a stretch of street turns: its largest single bend and its total, in degrees. */
function bends(path: Point[]): { sharpest: number; total: number } {
  let sharpest = 0;
  let total = 0;
  let before: number | null = null;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    if (!a || !b || Math.hypot(b[0] - a[0], b[1] - a[1]) < 3) continue;
    const heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (before !== null) {
      let turn = Math.abs(heading - before) % (Math.PI * 2);
      if (turn > Math.PI) turn = Math.PI * 2 - turn;
      sharpest = Math.max(sharpest, turn);
      total += turn;
    }
    before = heading;
  }
  return { sharpest: (sharpest * 180) / Math.PI, total: (total * 180) / Math.PI };
}

/** The best stretch for a name at one size and spelling, or nothing if none is long enough. */
function place(name: string, text: string, size: number, clear: number): Placement | null {
  const need = room(text, size);
  let best: Placement | null = null;
  for (const points of streetsByName.get(name) ?? []) {
    // Only the part of the street inside the map, with a margin so names never touch the edge.
    const inside = points.filter(([x, y]) => Math.abs(x) < HALF - 20 && Math.abs(y) < HALF - 20);
    const total = length(inside);
    if (inside.length < 2 || total < need) continue;
    // Slide the name along the street and keep the spot nearest the Venue that is clear of it.
    for (let from = 0; from <= total - need + 0.01; from += 4) {
      const path = slice(inside, from, from + need);
      if (path.length < 2) continue;
      if (path.some(([x, y]) => Math.hypot(x, y) < clear)) continue;
      // Letters set round a sharp corner come apart, so a name only goes on a nearly straight run.
      const turns = bends(path);
      if (turns.sharpest > 38 || turns.total > 75) continue;
      // How far its farthest letter is, which is what has to stay inside the lit part of the map.
      const distance = Math.max(...path.map(([x, y]) => Math.hypot(x, y)));
      if (!best || distance < best.distance) best = { text, size, path, distance };
    }
  }
  return best;
}

const streetsByName = new Map<string, Point[][]>(
  [...labelCandidates].map(([name, pieces]) => [name, chain(pieces)]),
);
const labels: string[] = [];
const labelPaths: string[] = [];
let labelId = 0;
const placed: Placement[] = [];
for (const name of labelCandidates.keys()) {
  // The Venue's own street is what a visitor looks for first, so it may be spelt short until it
  // fits on the stretch beside the building.
  const venueStreet = name === ADDRESS_STREET;
  const spellings = venueStreet ? [name, abbreviate(name), initials(name)] : [name];
  search: for (const clear of venueStreet ? CLEAR_STREET : CLEAR) {
    for (const text of spellings) {
      const found = place(name, text, LABEL_SIZE, clear);
      if (found) {
        placed.push(found);
        break search;
      }
    }
  }
}
for (const found of placed) {
  const first = found.path[0];
  const last = found.path[found.path.length - 1];
  const ordered = first && last && last[0] < first[0] ? [...found.path].reverse() : found.path;
  const id = `street-${labelId++}`;
  labelPaths.push(`<path id="${id}" d="${line(ordered)}"/>`);
  labels.push(
    `<text class="map-label" dy="${(found.size * 0.35).toFixed(2)}"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${found.text}</textPath></text>`,
  );
}

const streetLayers = STREETS.map((street) => {
  const paths = streets.get(street.className);
  return paths
    ? `<path class="${street.className}" stroke-width="${street.width}" d="${paths.join("")}"/>`
    : "";
}).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-HALF} ${-HALF} ${HALF * 2} ${HALF * 2}" preserveAspectRatio="xMidYMid slice" focusable="false" aria-hidden="true">
<!-- Generated by tools/build-venue-map.ts from OpenStreetMap data (ODbL). Do not edit by hand. -->
<defs>${labelPaths.join("")}</defs>
<rect class="map-ground" x="${-HALF * 2}" y="${-HALF * 2}" width="${HALF * 4}" height="${HALF * 4}"/>
<path class="map-green" d="${greens.join("")}"/>
<path class="map-building" d="${buildings.join("")}"/>
<g class="map-streets" fill="none" stroke-linecap="round" stroke-linejoin="round">${streetLayers}</g>
<g class="map-stops">${stops.map(([x, y]) => `<circle cx="${Math.round(x)}" cy="${Math.round(y)}" r="4"/>`).join("")}</g>
<g class="map-labels">${labels.join("")}</g>
<path class="map-venue" d="${venueShape}"/>
</svg>
`;

await Bun.write(OUTPUT, svg);
console.log(
  `Wrote ${OUTPUT.pathname}: ${buildings.length} buildings, ${labels.length} street names, ${stops.length} stops, ${(svg.length / 1024).toFixed(0)} KB.`,
);
