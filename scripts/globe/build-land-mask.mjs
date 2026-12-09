import {mkdir, readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {geoEquirectangular, geoPath} from "d3-geo";
import sharp from "sharp";
import {feature} from "topojson-client";

const WIDTH = 1024;
const HEIGHT = 512;
const OUT_DIR = "public/textures/globe";

const require = createRequire(import.meta.url);
const topology = JSON.parse(await readFile(require.resolve("world-atlas/land-110m.json"), "utf8"));
const land = feature(topology, topology.objects.land);

const projection = geoEquirectangular().fitExtent([[0, 0], [WIDTH, HEIGHT]], {type: "Sphere"});
const path = geoPath(projection)(land);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <rect width="100%" height="100%" fill="#000"/>
  <path d="${path}" fill="#fff"/>
</svg>`;

await mkdir(OUT_DIR, {recursive: true});
await sharp(Buffer.from(svg)).grayscale().png({compressionLevel: 9, palette: true, colors: 2}).toFile(`${OUT_DIR}/land.png`);
console.log(`${OUT_DIR}/land.png ${WIDTH}x${HEIGHT}`);
