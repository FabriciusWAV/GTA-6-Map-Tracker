/* Builds the ready-made Stream Deck profiles that ship with the plugin
   (profiles/vi-keys.streamDeckProfile for 15-key decks, vi-plus for Stream Deck +).
   A .streamDeckProfile is a zip: <id>.sdProfile/manifest.json + Profiles/<PAGE>/manifest.json.
   Used by scripts/install-streamdeck.mjs; run alone to write them into a folder:
     node scripts/build-streamdeck-profiles.mjs <out-folder>                        */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const PLUGIN = { Name: 'VI Map Tracker', UUID: 'com.vimap.tracker', Version: '1.1.0.0' };
const A = (uuid, name, settings) => ({ uuid: 'com.vimap.tracker.' + uuid, name, settings: settings || {} });
const act = (a, label) => A('action', label, { action: a });
const type = (sub, label) => A('type', label, { sub });

/* "column,row" → key */
export const LAYOUTS = {
  'vi-keys': {                     // Stream Deck / MK.2: 5 × 3
    deviceType: 0, name: 'VI Map Tracker',
    keys: {
      '0,0': A('overall', 'Completion'), '1,0': A('target', 'Next target'), '2,0': type('stunts', 'Stunts'), '3,0': type('cocaine-flamingos', 'Flamingos'), '4,0': type('collectible-cards', 'Cards'),
      '0,1': act('foundnext', 'Found + next'), '1,1': act('next', 'Next'), '2,1': act('undo', 'Undo'), '3,1': act('route', 'Route'), '4,1': act('hide', 'Hide found'),
      '0,2': act('page-map', 'Map'), '1,2': act('page-missing', 'Missing'), '2,2': type('waink-locations', 'WAiNK'), '3,2': type('basketball-hoops', 'Hoops'), '4,2': type('illegal-operations', 'Illegal Ops')
    }
  },
  'vi-plus': {                     // Stream Deck +: 4 × 2 keys (dials left free)
    deviceType: 7, name: 'VI Map Tracker', encoders: true,
    keys: {
      '0,0': A('overall', 'Completion'), '1,0': A('target', 'Next target'), '2,0': act('foundnext', 'Found + next'), '3,0': act('undo', 'Undo'),
      '0,1': type('stunts', 'Stunts'), '1,1': act('next', 'Next'), '2,1': act('route', 'Route'), '3,1': act('page-missing', 'Missing')
    }
  }
};

/* ---------- tiny zip writer (stored, no compression) ---------- */
function zip(files) {
  const local = [], central = []; let off = 0;
  for (const [name, data] of files) {
    const n = Buffer.from(name), d = Buffer.from(data), crc = zlib.crc32(d) >>> 0;
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(d.length, 22); h.writeUInt16LE(n.length, 26);
    local.push(h, n, d);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    central.push(c, n);
    off += 30 + n.length + d.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...local, cd, end]);
}

/* stable ids, so a rebuild gives the same profile */
function uuidFrom(s) { const h = crypto.createHash('sha1').update(s).digest('hex'); return [h.slice(0, 8), h.slice(8, 12), '4' + h.slice(13, 16), '8' + h.slice(17, 20), h.slice(20, 32)].join('-'); }

export function buildProfile(id) {
  const L = LAYOUTS[id], prof = uuidFrom('vimap-profile-' + id), page = uuidFrom('vimap-page-' + id);
  const actions = {};
  for (const [pos, a] of Object.entries(L.keys)) {
    actions[pos] = { ActionID: uuidFrom('vimap-' + id + '-' + pos), LinkedTitle: true, Name: a.name, Plugin: PLUGIN, Resources: null,
                     Settings: a.settings, State: 0, States: [{}], UUID: a.uuid };
  }
  const controllers = [{ Type: 'Keypad', Actions: actions }];
  if (L.encoders) controllers.push({ Type: 'Encoder', Actions: null });
  const top = { Name: L.name, Pages: { Current: page, Default: page, Pages: [page] }, Version: '3.0' };
  const pageManifest = { Controllers: controllers, Icon: '', Name: L.name };
  return zip([
    [prof + '.sdProfile/manifest.json', JSON.stringify(top, null, '\t')],
    [prof + '.sdProfile/Profiles/' + page.toUpperCase() + '/manifest.json', JSON.stringify(pageManifest, null, '\t')]
  ]);
}

export function writeProfiles(outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  return Object.keys(LAYOUTS).map((id) => { const f = path.join(outDir, id + '.streamDeckProfile'); fs.writeFileSync(f, buildProfile(id)); return f; });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = process.argv[2]; if (!out) { console.error('usage: node scripts/build-streamdeck-profiles.mjs <out-folder>'); process.exit(1); }
  writeProfiles(out).forEach((f) => console.log('wrote ' + f));
}
