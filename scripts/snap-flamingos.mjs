/**
 * Move approximate Cocaine Flamingo markers next to the GTADB landmark their
 * hint names ("east of the Rusty Anchor" -> 40 m east of The Rusty Anchor).
 *
 *   node scripts/snap-flamingos.mjs          -> writes data/flamingo-snaps.js
 *   node scripts/snap-flamingos.mjs --report -> also prints every decision
 *
 * Landmark data: GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org
 * Only landmarks within MAX_DIST of the flamingo's named area are considered,
 * so a common name (e.g. "247") can't pull a marker across the map.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const REPORT = process.argv.includes('--report');
const MAX_DIST = 1600;          // metres from the area anchor (named landmarks)
const TYPE_DIST = 900;          // place-type matches must be this close and unique
const window = {};
globalThis.window = window;
for (const f of ['data/config.js', 'data/areas.js', 'data/markers.js', 'data/community-markers.js']) {
  new Function('window', fs.readFileSync(path.join(ROOT, f), 'utf8'))(window);
}
const P = window.GTA_CONFIG.map.poster.world;
const toWorld = (c) => ({ x: P.minX + c.x * (P.maxX - P.minX), y: P.maxY - c.y * (P.maxY - P.minY) });

/* ---- landmarks: name variants -> list of {x,y,name,tags} ---- */
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/gtadb-landmarks.json'), 'utf8'));
const marks = Object.entries(raw).filter(([, e]) => Array.isArray(e) && Array.isArray(e[1])).map(([k, e]) => ({
  id: k, full: String(e[0]), name: String(e[0]).split(',')[0].trim(), x: e[1][0], y: e[1][1], tags: e[6] || []
}));
const norm = (s) => s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' &]+/g, ' ').replace(/\s+/g, ' ').trim();
const STOP = new Set(['house', 'bridge', 'beach', 'park', 'dock', 'pier', 'lake', 'river', 'motel', 'hotel', 'bar', 'cafe', 'shop', 'store',
  'garage', 'church', 'school', 'island', 'the', 'pool', 'cave', 'wreck', 'shipwreck', 'gas station', 'warehouse', 'construction site',
  'pawn shop', 'empty lot', 'lighthouse', 'salon', 'barber shop', 'souvenir shop']);
/* areas, not points: a lake/marsh/canyon label is no better than our area anchor */
const REGION = /\b(marsh|canyon|lake|swamp|county|keys?|islands?|bay|sound|river|national park|state park|pine)$/i;
const isPoint = (m, areaName) => /[a-z]{3}/i.test(m.name) && !REGION.test(m.name) && !m.tags.includes('natural') && norm(m.name) !== norm(areaName);
function variants(name) {
  const n = norm(name), out = new Set([n]);
  if (n.startsWith('the ')) out.add(n.slice(4));
  return [...out].filter((v) => v.length >= 4 && !STOP.has(v));
}
const byVariant = new Map();
for (const m of marks) for (const v of variants(m.name)) {
  if (!byVariant.has(v)) byVariant.set(v, []);
  byVariant.get(v).push(m);
}

/* generic place words in hints -> GTADB tags (used only if exactly one such landmark is near) */
/* [hint pattern, landmark test] – used only if exactly ONE such landmark is within TYPE_DIST */
const byTag = (t) => (m) => m.tags.includes(t);
const byName = (re) => (m) => re.test(m.name);
const GENERIC = [
  [/\bgas station\b|\bltd gas\b/, byTag('#gas')], [/\bpolice (department|station)\b/, byTag('#police')],
  [/\bmotel\b/, byName(/motel|\binn\b/i)], [/\bmini-?mart\b/, byTag('#supermarket')],
  [/\bsouvenir shop\b/, byName(/souvenir/i)], [/\b(beauty )?salon\b/, (m) => /salon/i.test(m.name) || m.tags.includes('#hair')],
  [/\bbarber\b/, (m) => /barber/i.test(m.name) || m.tags.includes('#hair')], [/\bpawn shop\b/, byName(/pawn/i)],
  [/\blighthouse\b/, byName(/lighthouse/i)], [/\bcommunity.center\b/, byName(/community cent/i)],
  [/\bmotorcycle workshop\b/, (m) => m.tags.includes('#bikeshop') || /motorcycle (shop|works|customs|garage)/i.test(m.name)],
  [/\bradar\b/, byName(/radar/i)], [/\bgun shop\b/, byTag('#guns')], [/\belectronics store\b/, byTag('#electronics')],
  [/\b247\b/, byName(/\b247\b/i)], [/\bspray shop\b|pay.?n.?spray/, (m) => m.tags.includes("#pay'n'spray") || /spray/i.test(m.name)]
];
const DIRS = { north: [0, 1], south: [0, -1], east: [1, 0], west: [-1, 0], northeast: [0.71, 0.71], northwest: [-0.71, 0.71],
  southeast: [0.71, -0.71], southwest: [-0.71, -0.71] };

const flamingos = window.GTA_MARKERS.filter((m) => m.subcategory === 'cocaine-flamingos');
const snaps = {}, used = new Map(), log = [];
let named = 0, generic = 0, kept = 0;

for (const f of flamingos) {
  const hint = f.hints[0] || '', h = norm(hint);
  const area = toWorld(window.GTA_AREAS[f.location] ? { x: window.GTA_AREAS[f.location][0], y: window.GTA_AREAS[f.location][1] } : f.coords);
  const dist = (m) => Math.hypot(m.x - area.x, m.y - area.y);

  // 1) named landmark mentioned in the hint (longest name wins), nearest instance to the area
  let best = null;
  for (const [v, list] of byVariant) {
    if (!new RegExp('(^|[^a-z0-9])' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9])').test(h)) continue;
    const near = list.filter((m) => dist(m) <= MAX_DIST && isPoint(m, f.location)).sort((a, b) => dist(a) - dist(b))[0];
    if (near && (!best || v.length > best.v.length)) best = { v, m: near };
  }
  let how = 'named';
  // 2) generic place type with exactly one candidate nearby
  if (!best) {
    for (const [re, test] of GENERIC) {
      const mm = h.match(re); if (!mm) continue;
      const near = marks.filter((m) => test(m) && isPoint(m, f.location) && dist(m) <= TYPE_DIST);
      if (near.length === 1) { best = { v: mm[0], m: near[0] }; how = 'type'; break; }
    }
  }
  if (!best) { kept++; log.push(`AREA   ${f.id}  ${f.location}: ${hint}`); continue; }

  // offset: "<direction> of X" -> 45 m that way; otherwise 15 m (next to / in front of / behind)
  const at = h.indexOf(best.v), before = at >= 0 ? h.slice(0, at) : h;
  const dm = before.match(/\b(north|south|east|west)(east|west)?\b(?!.*\b(north|south|east|west))/);
  const dir = dm ? DIRS[dm[1] + (dm[2] || '')] : null;
  const dl = dir ? 45 : 15;
  const n = used.get(best.m.id) || 0; used.set(best.m.id, n + 1);     // fan out flamingos sharing one landmark
  const ang = n * 2.4, fan = n ? 12 : 0;
  const x = Math.round(best.m.x + (dir ? dir[0] : 0) * dl + Math.cos(ang) * fan + (dir ? 0 : (n ? 0 : 10)));
  const y = Math.round(best.m.y + (dir ? dir[1] : 0) * dl + Math.sin(ang) * fan);
  snaps[f.id] = { x, y, anchor: best.m.name, anchorId: best.m.id, how, dir: dm ? dm[0] : null,
    moved: Math.round(Math.hypot(x - toWorld(f.coords).x, y - toWorld(f.coords).y)) };
  if (how === 'named') named++; else generic++;
  log.push(`${how.toUpperCase().padEnd(6)} ${f.id}  ${f.location}: "${hint}"  ->  ${best.m.full}  (${Math.round(dist(best.m))} m from area, ${dm ? dm[0] + ' 45 m' : 'next to'})`);
}

const out = `/* GENERATED by scripts/snap-flamingos.mjs – do not edit by hand.
   Cocaine Flamingo markers moved next to the GTADB landmark their hint names.
   Landmark positions: GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org
   how: "named" = landmark named in the hint, "type" = the only matching place type nearby
   ${named} named · ${generic} by type · ${kept} still area-only */
window.GTA_FLAMINGO_SNAPS = ${JSON.stringify(snaps, null, 1)};
`;
fs.writeFileSync(path.join(ROOT, 'data/flamingo-snaps.js'), out);
if (REPORT) console.log(log.join('\n'));
console.log(`\n${flamingos.length} flamingos: ${named} snapped to a named landmark, ${generic} by place type, ${kept} still area-only`);
