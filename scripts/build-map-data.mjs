// Builds src/lib/geo/map-data.json from open boundary data.
// Usage: node scripts/build-map-data.mjs <districts.geojson> <subdistricts.geojson> <lake.json>
// Sources: OpenGISData-Thailand (CC BY 4.0) for district and subdistrict boundaries;
// OpenStreetMap via Nominatim (ODbL) for the Kwan Phayao outline.
import fs from 'node:fs';
import path from 'node:path';

const [districtsPath, subdistrictsPath, lakePath] = process.argv.slice(2);
if (!districtsPath || !subdistrictsPath || !lakePath) {
  console.error('Usage: node scripts/build-map-data.mjs <districts.geojson> <subdistricts.geojson> <lake.json>');
  process.exit(1);
}
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const districts = readJson(districtsPath).features;
const subdistricts = readJson(subdistrictsPath).features;
const lakeHits = readJson(lakePath);

const HOME = 'พะเยา';
const NEIGHBOURS = ['เชียงราย', 'ลำปาง', 'น่าน'];
const WIDTH = 1000;

const rings = geometry => geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
const home = districts.filter(f => f.properties.pro_th === HOME);
if (home.length !== 9) throw new Error(`Expected 9 districts in ${HOME}, found ${home.length}`);

let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
for (const f of home) for (const poly of rings(f.geometry)) for (const [lon, lat] of poly[0]) {
  minLon = Math.min(minLon, lon); maxLon = Math.max(maxLon, lon);
  minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat);
}
const padLon = (maxLon - minLon) * 0.07, padLat = (maxLat - minLat) * 0.05;
minLon -= padLon; maxLon += padLon; minLat -= padLat; maxLat += padLat;
const lat0 = (minLat + maxLat) / 2;
const cos = Math.cos(lat0 * Math.PI / 180);
const k = WIDTH / ((maxLon - minLon) * cos);
const HEIGHT = Math.round((maxLat - minLat) * k);
const project = ([lon, lat]) => [(lon - minLon) * cos * k, (maxLat - lat) * k];

function simplify(points, tolerance) {
  if (points.length < 4) return points;
  const sq = tolerance * tolerance;
  const keep = new Uint8Array(points.length); keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a], [bx, by] = points[b];
    const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy;
    let worst = -1, index = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = points[i];
      let t = len ? ((px - ax) * dx + (py - ay) * dy) / len : 0;
      t = Math.max(0, Math.min(1, t));
      const ex = ax + t * dx - px, ey = ay + t * dy - py, d = ex * ex + ey * ey;
      if (d > worst) { worst = d; index = i; }
    }
    if (worst > sq) { keep[index] = 1; stack.push([a, index], [index, b]); }
  }
  return points.filter((_, i) => keep[i]);
}
const round = n => Math.round(n * 10) / 10;
function toPath(geometry, tolerance) {
  let d = '';
  for (const poly of rings(geometry)) for (const ring of poly) {
    const pts = simplify(ring.map(project), tolerance);
    if (pts.length < 3) continue;
    d += 'M' + pts.map(([x, y]) => `${round(x)} ${round(y)}`).join('L') + 'Z';
  }
  return d;
}
function centroid(geometry) {
  let area = 0, cx = 0, cy = 0;
  for (const poly of rings(geometry)) {
    const pts = poly[0].map(project);
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const cross = pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
      area += cross; cx += (pts[j][0] + pts[i][0]) * cross; cy += (pts[j][1] + pts[i][1]) * cross;
    }
  }
  area /= 2;
  return [round(cx / (6 * area)), round(cy / (6 * area))];
}
const inView = geometry => rings(geometry).some(poly => poly[0].some(([lon, lat]) =>
  lon >= minLon - 0.2 && lon <= maxLon + 0.2 && lat >= minLat - 0.2 && lat <= maxLat + 0.2));

const lakeHit = lakeHits.find(hit => hit.geojson && /Polygon/.test(hit.geojson.type));
if (!lakeHit) throw new Error('Lake polygon missing');

const out = {
  attribution: {
    boundaries: 'ขอบเขตการปกครอง: OpenGISData-Thailand (CC BY 4.0)',
    lake: 'กว๊านพะเยา: © ผู้ร่วมพัฒนา OpenStreetMap (ODbL)',
  },
  view: { width: WIDTH, height: HEIGHT },
  bounds: { minLon, maxLon, minLat, maxLat },
  districts: home.map(f => ({
    name: f.properties.amp_th,
    code: f.properties.amp_code,
    d: toPath(f.geometry, 0.9),
    center: centroid(f.geometry),
  })).sort((a, b) => a.code.localeCompare(b.code)),
  neighbours: NEIGHBOURS.map(province => ({
    province,
    d: districts.filter(f => f.properties.pro_th === province && inView(f.geometry)).map(f => toPath(f.geometry, 2.2)).join(''),
  })),
  lake: { name: 'กว๊านพะเยา', d: toPath(lakeHit.geojson, 0.6), center: centroid(lakeHit.geojson) },
  tambons: subdistricts
    .filter(f => f.properties.pro_th === HOME || f.properties.pro_th === 'เชียงราย')
    .map(f => {
      const [x, y] = project([f.properties.lon, f.properties.lat]);
      return { tambon: f.properties.tam_th, amphoe: f.properties.amp_th, province: f.properties.pro_th, x: round(x), y: round(y) };
    }),
};

const target = path.resolve('src/lib/geo/map-data.json');
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, JSON.stringify(out));
console.log(`Wrote ${target}: ${out.districts.length} districts, ${out.tambons.length} tambons, view ${WIDTH}x${HEIGHT}, ${(fs.statSync(target).size / 1024).toFixed(0)} KB`);
