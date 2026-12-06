/**
 * Import IGN map locations (private use, with IGN's permission per the site owner).
 *
 *   node scripts/import-ign.mjs
 *
 * Input:  data/ign/ign-markers.json   (exported from the IGN map page: lat/lng in Map Genie's
 *                                      Web-Mercator space) + data/gtadb-landmarks.json
 * Output: data/ign-markers.js          (window.GTA_IGN_MARKERS, game coordinates in metres)
 *
 * Calibration: IGN names that match a GTADB landmark name exactly give control points
 * (Mercator x/y -> game metres). An affine transform is fitted by least squares, outliers
 * (> 3× median error) are dropped and the fit repeated.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const ign = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/ign/ign-markers.json'), 'utf8'));
/* optional: per-location descriptions + screenshots (data/ign/ign-media.json, exported from the same IGN map) */
const mediaFile = path.join(ROOT, 'data/ign/ign-media.json');
const media = fs.existsSync(mediaFile) ? JSON.parse(fs.readFileSync(mediaFile, 'utf8')).byLocationId : {};
const cleanText = (t) => String(t || '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[(.+?)\]\((.+?)\)/g, '$1').replace(/^Location:\s*/i, '').trim();
const IMG_SRC = 'IGN interactive map (Map Genie)';
const IMG_ATTR = 'Screenshot: IGN / Map Genie – used with permission (private use)';
const gtadb = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/gtadb-landmarks.json'), 'utf8'));

/* ---------- Mercator ---------- */
const RAD = Math.PI / 180;
const merc = (lat, lng) => [lng, Math.log(Math.tan(Math.PI / 4 + lat * RAD / 2)) / RAD];

/* ---------- control points ---------- */
const norm = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/[’']/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();
const gIndex = new Map();
for (const e of Object.values(gtadb)) {
  if (!Array.isArray(e) || !Array.isArray(e[1]) || e[1].length < 2) continue;
  const n = norm(String(e[0]).split(',')[0]);
  if (n.length < 5) continue;
  if (!gIndex.has(n)) gIndex.set(n, []);
  gIndex.get(n).push(e[1]);
}
const iCount = new Map();
for (const m of ign.markers) { const n = norm(m[4]); iCount.set(n, (iCount.get(n) || 0) + 1); }
let pts = [];
for (const m of ign.markers) {
  const n = norm(m[4]);
  const g = gIndex.get(n);
  if (!g || g.length !== 1 || iCount.get(n) !== 1) continue;      // unique on both sides only
  pts.push({ name: m[4], src: merc(m[2], m[3]), dst: g[0] });
}

/* ---------- affine least squares: dst = A·[x, y, 1] ---------- */
function solve3(M, v) {                 // Gaussian elimination, 3×3
  const a = M.map((r, i) => [...r, v[i]]);
  for (let c = 0; c < 3; c++) {
    let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]];
    for (let r = 0; r < 3; r++) if (r !== c) { const f = a[r][c] / a[c][c]; for (let k = c; k < 4; k++) a[r][k] -= f * a[c][k]; }
  }
  return a.map((r, i) => r[3] / r[i]);
}
function fit(ps) {
  const N = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bx = [0, 0, 0], by = [0, 0, 0];
  for (const p of ps) {
    const r = [p.src[0], p.src[1], 1];
    for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) N[i][j] += r[i] * r[j]; bx[i] += r[i] * p.dst[0]; by[i] += r[i] * p.dst[1]; }
  }
  return [solve3(N, bx), solve3(N, by)];
}
const apply = (A, s) => [A[0][0] * s[0] + A[0][1] * s[1] + A[0][2], A[1][0] * s[0] + A[1][1] * s[1] + A[1][2]];
const err = (A, p) => { const q = apply(A, p.src); return Math.hypot(q[0] - p.dst[0], q[1] - p.dst[1]); };

console.log(`control points (unique exact name matches): ${pts.length}`);
let A = fit(pts);
for (let it = 0; it < 4; it++) {
  const errs = pts.map((p) => err(A, p)).sort((a, b) => a - b);
  const med = errs[Math.floor(errs.length / 2)];
  const keep = pts.filter((p) => err(A, p) <= Math.max(3 * med, 40));
  if (keep.length === pts.length) break;
  pts = keep; A = fit(pts);
}
const errs = pts.map((p) => err(A, p)).sort((a, b) => a - b);
const stat = { used: pts.length, median: Math.round(errs[Math.floor(errs.length / 2)]), p90: Math.round(errs[Math.floor(errs.length * 0.9)]), max: Math.round(errs[errs.length - 1]) };
console.log('fit:', stat, 'A =', JSON.stringify(A.map((r) => r.map((v) => +v.toPrecision(10)))));

/* ---------- type mapping: IGN type -> our subcategory ---------- */
const CARD_SETS = ['Los Santos Corkers', 'Vice City Flamingos', 'Liberty City Swingers', 'Vice City Narcos', 'Los Santos Panic',
  'Liberty City Penetrators', 'Vice City Manatees', 'Los Santos Pounders', 'Liberty City Wrath', 'Vice City Club de Futbol',
  'B.A.M. Backyard Wrestling', "America's Next Top Hooker", 'Jack of Hearts', 'Delights', 'Nine1Nine', "Right Wing: America's Hero",
  'Ed Universe', 'Legends of Ratface'];
const GANGS = ['Kingfishers', 'Kolt & Associates', 'M7', 'La Polilla Negra', 'Final Chapter', 'San4San', 'PTT Youngin$', 'The Guardia Brothers', 'Criminals'];
const RACES = ['Thrillbilly Mud Club', 'Animal Crackers', "Hit 'n' Run VC", 'Hamlet Boone Speedway', 'Ambrosia Raceway', 'Gellhorn Raceway', 'Racing Introduction'];
const MAP = {
  'Cocaine Flamingo': 'cocaine-flamingos', 'Basketball Hoop': 'basketball-hoops',
  'Stunt Jump': 'stunts', 'Base Jump': 'stunts', 'Knife Flight': 'stunts', 'Under the Bridge': 'stunts',
  'Landmark': 'waink-locations', 'Curiosity': 'waink-locations', 'Sculpture': 'waink-locations', 'Peewee Billboard': 'waink-locations', 'NoFlusher Tag': 'waink-locations',
  'Underwater Discoveries': 'underwater-discoveries', 'Magazine, Book, or Comic': 'magazines', 'Meditation Spot': 'meditation-spots',
  'Unique Playlist': 'unique-playlists', 'Shipwreck': 'kenton-shipwrecks', "Kenton's Treasure": 'kenton-treasures',
  'Top Fun Drones': 'drone-trials', 'Shooting Range': 'shooting-ranges', 'Pool Table': 'pool-tables',
  'Golf Course': 'golf-courses', 'Mini-Golf Course': 'golf-courses', 'Arcade Machine': 'arcades', 'Racing Challenge': 'race-challenges',
  'Bank': 'bank-jobs', 'Big Bank': 'vaults', 'Payday Loans': 'payday-loans',
  'Low-End Jewelry Store': 'smash-n-grabs', 'High-End Jewelry Store': 'smash-n-grabs', 'Pawn Shop': 'smash-n-grabs',
  'Convenience Store': 'stick-ups', 'Liquor Store': 'stick-ups', 'Purchasable Garage': 'garages', 'Contact': 'fences'
};
CARD_SETS.forEach((t) => { MAP[t] = 'collectible-cards'; });
GANGS.forEach((t) => { MAP[t] = 'illegal-operations'; });
RACES.forEach((t) => { MAP[t] = 'races'; });

/* on the map, but not part of the game's 100% (guides: gamerant, powerpyx, finalboss – checked 2026-12-06) */
const EXTRA = { 'Illegal Goods Store': ['illegal-operations', 'Ultimate Edition bonus – not needed for 100%'] };

const SRC = { label: 'IGN GTA 6 interactive map', url: 'https://www.ign.com/maps/gta-6/leonida' };
const out = [], skipped = {};
for (const m of ign.markers) {
  const tn = ign.types[m[1]].name, sub = MAP[tn];
  if (!sub) { skipped[tn] = (skipped[tn] || 0) + 1; continue; }
  const [x, y] = apply(A, merc(m[2], m[3]));
  const o = { id: 'ign-' + m[0], name: m[4], subcategory: sub, world: { x: Math.round(x), y: Math.round(y) },
    verification: 'community', source: SRC, ign: { type: tn } };
  if (sub === 'collectible-cards') { o.location = tn; o.set = tn; }                       // card set
  else if (sub === 'magazines') o.set = m[4].replace(/\s+\d+$/, '');                  // "Endowed 2" -> title "Endowed" (copies of one title)
  else if (sub === 'unique-playlists') o.set = m[4].replace(/\s+\d+$/, '');              // "The Vault Radio 2" -> playlist "The Vault Radio"
  else if (sub === 'illegal-operations') o.location = tn;                                // gang
  else if (sub === 'races') o.location = tn;                                             // venue
  else if (sub === 'stunts' || sub === 'waink-locations' || sub === 'smash-n-grabs' || sub === 'stick-ups') o.location = tn;
  if (EXTRA[m[4]] && EXTRA[m[4]][0] === sub) o.extra = EXTRA[m[4]][1];
  if (m[5]) o.wiki = 'https://www.ign.com/wikis/gta-6/' + encodeURIComponent(m[5]);
  const md = media[m[0]];
  if (md) {
    if (md[0]) o.description = cleanText(md[0]);
    o.images = (md[1] || []).filter((u) => /^https:\/\/media\.mapgenie\.io\//.test(u)).map((u) => ({
      url: u, thumbnailUrl: u + '?width=340&format=jpg&auto=webp&quality=80',
      imageSource: IMG_SRC, imageAttribution: IMG_ATTR,
      caption: '',   /* IGN gives no caption; image order varies (location shot, in-game map view, close-up) */
      verificationStatus: 'community', spoiler: !!md[2]
    }));
  }
  out.push(o);
}
/* IGN's Safe markers ("Office Safe - Kingpin Bowling") -> the gang operation they sit in (nearest one),
   kept as safes[] in order of the map so the panel can name each safe (codes: data/safe-codes.js) */
{
  const ops = out.filter((o) => o.subcategory === 'illegal-operations');
  for (const m of ign.markers) {
    if (ign.types[m[1]].name !== 'Safe') continue;
    const [x, y] = apply(A, merc(m[2], m[3]));
    let best = null, bd = 400;
    for (const o of ops) { const d = Math.hypot(o.world.x - x, o.world.y - y); if (d < bd) { bd = d; best = o; } }
    if (!best) { skipped.Safe = (skipped.Safe || 0) + 1; continue; }
    (best.safes || (best.safes = [])).push({ id: 'ign-' + m[0], name: String(m[4]).split(' - ')[0].trim() || 'Safe' });
  }
  for (const o of ops) if (o.safes) o.safes.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}
const counts = {}; out.forEach((o) => { counts[o.subcategory] = (counts[o.subcategory] || 0) + 1; });
console.log('imported', out.length, counts);
console.log('with screenshots:', out.filter((o) => o.images && o.images.length).length, '· with descriptions:', out.filter((o) => o.description).length);
console.log('skipped types', skipped);

fs.writeFileSync(path.join(ROOT, 'data/ign-markers.js'),
`/* GENERATED by scripts/import-ign.mjs from data/ign/ign-markers.json – do not edit by hand.
   Source: IGN GTA 6 interactive map (Map Genie data), imported for private use with permission.
   Positions converted from IGN lat/lng to game metres (affine fit on ${stat.used} GTADB control points,
   median error ${stat.median} m, 90% within ${stat.p90} m). */
window.GTA_IGN_CALIBRATION = ${JSON.stringify({ A, ...stat })};
window.GTA_IGN_MARKERS = ${JSON.stringify(out)};
`);
console.log('wrote data/ign-markers.js');

/* ---------- progress migration: old approximate markers -> IGN markers ----------
   Same category; exact name match first (banks, stores, wrecks), otherwise the nearest
   unused IGN marker within 1500 m. Applied once in the browser by js/store.js. */
{
  const win = {}; globalThis.window = win;
  for (const f of ['data/config.js', 'data/areas.js', 'data/flamingo-snaps.js']) new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(win);
  win.GTA_MARKERS = [];
  new Function('window', fs.readFileSync(path.join(ROOT, 'data/community-markers.js'), 'utf8').replace(/if \(window\.GTA_IGN_MARKERS[^\n]*\n/, ''))(win);
  const P = win.GTA_CONFIG.map.poster.world;
  const pos = (m) => m.world || { x: P.minX + m.coords.x * (P.maxX - P.minX), y: P.maxY - m.coords.y * (P.maxY - P.minY) };
  const used = new Set(), mig = {};
  const old = win.GTA_MARKERS;
  for (const pass of ['name', 'near']) {
    for (const o of old) {
      if (mig[o.id]) continue;
      const cands = out.filter((n) => n.subcategory === o.subcategory && !used.has(n.id));
      let best = null;
      if (pass === 'name') best = cands.find((n) => norm(n.name) === norm(o.name)) || null;
      else {
        const p = pos(o); let bd = 1500;
        for (const n of cands) { const d = Math.hypot(n.world.x - p.x, n.world.y - p.y); if (d < bd) { bd = d; best = n; } }
      }
      if (best) { mig[o.id] = best.id; used.add(best.id); }
    }
  }
  fs.writeFileSync(path.join(ROOT, 'data/ign-migration.js'),
    '/* GENERATED by scripts/import-ign.mjs: old approximate marker id -> IGN marker id (progress migration) */\n' +
    'window.GTA_ID_MIGRATION = ' + JSON.stringify(mig) + ';\n');
  console.log('migration entries:', Object.keys(mig).length, 'of', old.length, 'old markers');
}
