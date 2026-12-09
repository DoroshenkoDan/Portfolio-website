import {mkdir, readFile, writeFile} from "node:fs/promises";
import {createRequire} from "node:module";
import countries from "i18n-iso-countries";
import {feature, mesh} from "topojson-client";

const OUT_DIR = "public/textures/globe";
const PRECISION = 100;

const require = createRequire(import.meta.url);
const topology = JSON.parse(await readFile(require.resolve("world-atlas/countries-110m.json"), "utf8"));
const objects = topology.objects.countries;

const round = (value) => Math.round(value * PRECISION) / PRECISION;
const flatten = (line) => line.flatMap(([lon, lat]) => [round(lon), round(lat)]);

const lines = mesh(topology, objects).coordinates.map(flatten);

const outlines = {};
for(const country of feature(topology, objects).features) {
  const code = country.id && countries.numericToAlpha2(country.id);
  if(!code) continue;
  const {type, coordinates} = country.geometry;
  const polygons = type === "Polygon" ? [coordinates] : coordinates;
  outlines[code] = polygons.flatMap((polygon) => polygon.map(flatten));
}

await mkdir(OUT_DIR, {recursive: true});
await writeFile(`${OUT_DIR}/borders.json`, JSON.stringify({lines, outlines}));
console.log(`${OUT_DIR}/borders.json: ${lines.length} lines, ${Object.keys(outlines).length} countries`);
