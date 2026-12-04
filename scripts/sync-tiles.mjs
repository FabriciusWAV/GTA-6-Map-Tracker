/**
 * Sync GTA VI map tiles + landmark data from the public gtadb.org repository.
 *
 *   node scripts/sync-tiles.mjs
 *
 * Source:  https://github.com/rolux/gtadb.org  (code MIT, data/tiles CC BY 4.0)
 * GTADB asks that nobody hotlinks gtadb.org – "simply git pull for updates" –
 * so this script does a sparse, shallow git checkout and copies:
 *   maps/tiles/6/day/**      -> tiles/day/**              (Z0–Z6, 256 px, ~86 MB)
 *   map/data/6/landmarks.json -> data/gtadb-landmarks.json
 *   LICENSE-DATA              -> tiles/LICENSE-DATA.txt
 * Attribution: "GTA VI Map Tiles (CC BY 4.0) — https://map.gtadb.org"
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gtadb-sync-'));
const git = (args, cwd) => execFileSync('git', args, { cwd, stdio: 'inherit' });

try {
  git(['clone', '--depth', '1', '--filter=blob:none', '--sparse', 'https://github.com/rolux/gtadb.org.git', tmp]);
  git(['sparse-checkout', 'set', 'maps/tiles/6/day', 'map/data/6'], tmp);

  const tilesOut = path.join(ROOT, 'tiles', 'day');
  fs.rmSync(tilesOut, { recursive: true, force: true });
  fs.mkdirSync(tilesOut, { recursive: true });
  let n = 0;
  for (const z of fs.readdirSync(path.join(tmp, 'maps/tiles/6/day'))) {
    const src = path.join(tmp, 'maps/tiles/6/day', z);
    if (!/^\d+$/.test(z) || !fs.statSync(src).isDirectory()) continue;
    fs.mkdirSync(path.join(tilesOut, z));
    for (const f of fs.readdirSync(src)) {
      if (!/^\d+,\d+,\d+\.jpg$/.test(f)) continue;      // only tile images
      fs.copyFileSync(path.join(src, f), path.join(tilesOut, z, f));
      n++;
    }
  }
  fs.copyFileSync(path.join(tmp, 'LICENSE-DATA'), path.join(ROOT, 'tiles', 'LICENSE-DATA.txt'));
  fs.copyFileSync(path.join(tmp, 'map/data/6/landmarks.json'), path.join(ROOT, 'data', 'gtadb-landmarks.json'));
  console.log(`Copied ${n} tiles + landmarks.json + LICENSE-DATA`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
