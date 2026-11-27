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
const labelCandidates = new Map<string, Point[]>();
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
    // Label each named street once, along its longest stretch.
    const name = tags.name;
    if (name && kind.className !== "road-path" && kind.className !== "road-minor") {
      const best = labelCandidates.get(name);
      if (!best || length(points) > length(best)) labelCandidates.set(name, points);
    }
  } else if (GREEN.has(tags.leisure ?? tags.landuse ?? tags.natural ?? "")) {
    greens.push(ring(points));
  }
}

const venueShape = ring(venue.geometry.map((p) => project(p.lat, p.lon)));

/** Street names along their streets, never upside down, and only where they fit. */
const LABEL_SIZE = 11;
const labels: string[] = [];
const labelPaths: string[] = [];
let labelId = 0;
for (const [name, points] of labelCandidates) {
  const inside = points.filter(([x, y]) => Math.abs(x) < HALF - 20 && Math.abs(y) < HALF - 20);
  if (inside.length < 2 || length(inside) < name.length * LABEL_SIZE * 0.55 + 30) continue;
  const first = inside[0];
  const last = inside[inside.length - 1];
  const ordered = first && last && last[0] < first[0] ? [...inside].reverse() : inside;
  const id = `street-${labelId++}`;
  labelPaths.push(`<path id="${id}" d="${line(ordered)}"/>`);
  labels.push(
    `<text class="map-label" dy="${LABEL_SIZE * 0.35}"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${name}</textPath></text>`,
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
