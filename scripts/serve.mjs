/**
 * Minimal static server with the cache headers the map needs.
 *   node scripts/serve.mjs [port]      (default 5173)
 * - tiles/**            Cache-Control: public, max-age=31536000, immutable
 *                        (tile files never change for a given path)
 * - everything else      Cache-Control: no-cache  (always revalidated, so
 *                        code/data edits show up on the next reload)
 * Use the same rules on your real host (Netlify/_headers, nginx, etc.).
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import os from 'node:os';
import { createPsn } from './psn.mjs';
import { mergeProgress } from './merge.mjs';

const COMPRESSIBLE = /\.(html|js|mjs|css|json|svg|txt|md|csv)$/i;
const zcache = new Map();

const ROOT = path.resolve(import.meta.dirname, '..');
const ARGS = process.argv.slice(2);
const PORT = +ARGS.find((a) => /^\d+$/.test(a)) || 5173;
/* By default only this computer can open the tracker (127.0.0.1 / ::1).
   Start with --lan (or set TRACKER_LAN=1) to let a phone/tablet on your Wi-Fi use it too. */
/* TRACKER_LAN=1 can also be written in .env, so the Start exe opens LAN mode too */
const envFileLan = (() => { try { return /^\s*TRACKER_LAN\s*=\s*1\s*$/m.test(fs.readFileSync(path.join(ROOT, '.env'), 'utf8')); } catch { return false; } })();
const LAN = ARGS.includes('--lan') || process.env.TRACKER_LAN === '1' || envFileLan;
const lanUrls = () => LAN ? Object.values(os.networkInterfaces()).flat()
  .filter((n) => n && n.family === 'IPv4' && !n.internal).map((n) => `http://${n.address}:${PORT}/`) : [];
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json; charset=utf-8'
};

/* ---------- live progress for the OBS overlay (overlay.html) ----------
   POST /api/progress          the tracker sends a small summary on every change
                               (only accepted from this server's own pages)
   GET  /api/progress          current summary (JSON)
   GET  /api/progress/stream   Server-Sent Events: pushes every update instantly
   The last summary is kept in data/progress-live.json so the overlay still shows
   your numbers after a restart. */
const LIVE_FILE = path.join(ROOT, 'data', 'progress-live.json');
let live = null;
try { live = JSON.parse(fs.readFileSync(LIVE_FILE, 'utf8')); } catch { live = null; }
const streams = new Set();
/* writes must come from a page served by this server itself (Origin host == Host header) */
const sameOrigin = (req) => {
  const o = req.headers.origin;
  if (!o) return true;
  try { return new URL(o).host === req.headers.host; } catch { return false; }
};
/* local mode: refuse requests whose Host is not this computer (stops DNS-rebinding tricks from other websites) */
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
const hostOk = (req) => LAN || LOCAL_HOST.test(req.headers.host || '');
/* the PSN token can only be changed from this computer, even in LAN mode */
const fromThisPc = (req) => /^(127\.|::1$|::ffff:127\.)/.test(req.socket.remoteAddress || '');
/* ---------- PlayStation trophy sync (scripts/psn.mjs) ----------
   GET  /api/psn/status   last sync: game, trophy list with earned flags (never the tokens)
   POST /api/psn/sync     check PSN now */
const psn = createPsn(ROOT);
/* a newly earned trophy is pushed to every overlay as an SSE "trophy" event (overlay.html shows a popup) */
/* tracker pages (phone + PC) listen on GET /api/events: "sync" after every backup save, "trophy" for new trophies */
const evStreams = new Set();
const sendEvent = (type, data) => { const msg = 'event: ' + type + '\ndata: ' + JSON.stringify(data) + '\n\n'; evStreams.forEach((s) => s.write(msg)); };
const sendTrophy = (t) => { const msg = 'event: trophy\ndata: ' + JSON.stringify(t) + '\n\n'; streams.forEach((s) => s.write(msg)); sendEvent('trophy', t); };
psn.onTrophy(sendTrophy);
const SAMPLE_TROPHY = { id: -1, name: 'Sample Trophy', detail: 'This is how a new trophy will look on stream', type: 'gold', icon: '', rate: 12.3, earnedAt: 0, game: 'Grand Theft Auto VI', test: true };
function api(req, res, rel) {
  const json = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  if (rel === '/api/psn/status' && req.method === 'GET') { res.writeHead(200, json).end(JSON.stringify(psn.status())); return true; }
  if (rel === '/api/psn/sync' && req.method === 'POST') {
    if (!sameOrigin(req)) { res.writeHead(403, json).end('{"error":"origin"}'); return true; }
    psn.sync().then((st) => res.writeHead(200, json).end(JSON.stringify(st)));
    return true;
  }
  /* POST /api/trophy/test   sends a sample trophy popup to every open overlay (the overlay maker's "Test in OBS") */
  if (rel === '/api/trophy/test' && req.method === 'POST') {
    if (!sameOrigin(req)) { res.writeHead(403, json).end('{"error":"origin"}'); return true; }
    const last = (psn.status().trophies || []).filter((t) => t.earned).sort((a, b) => b.earnedAt - a.earnedAt)[0];
    sendTrophy(last ? { id: last.id, name: last.name, detail: last.detail, type: last.type, icon: /^https:\/\//.test(last.icon || '') ? last.icon : '',
                        rate: last.rate, earnedAt: last.earnedAt, game: (psn.status().title || {}).name || '', test: true } : { ...SAMPLE_TROPHY, earnedAt: Date.now() });
    res.writeHead(204).end(); return true;
  }
  /* POST /api/psn/connect {npsso} saves the token to .env · POST /api/psn/disconnect removes it */
  if ((rel === '/api/psn/connect' || rel === '/api/psn/disconnect') && req.method === 'POST') {
    if (!sameOrigin(req) || !fromThisPc(req) || !/application\/json/.test(req.headers['content-type'] || '')) { res.writeHead(403, json).end('{"error":"origin"}'); return true; }
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 4096) req.destroy(); });
    req.on('end', async () => {
      let o = {}; try { o = JSON.parse(body || '{}'); } catch {}
      const st = rel === '/api/psn/connect' ? await psn.connect(o.npsso) : psn.disconnect();
      res.writeHead(200, json).end(JSON.stringify(st));
    });
    return true;
  }
  if (rel === '/api/events' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write('retry: 3000\n\n');
    evStreams.add(res);
    const ping = setInterval(() => res.write(': ping\n\n'), 25000);
    req.on('close', () => { clearInterval(ping); evStreams.delete(res); });
    return true;
  }
  /* POST /api/hotkey?action=…   global hotkeys (F9/F10 in the launcher, a Stream Deck …) – only from this PC.
     Actions: see HOTKEY_ACTIONS (README ▸ Stream Deck lists what each one does). 
     Requests from web pages carry an Origin header and are refused unless they come from the tracker itself. */
  if (rel === '/api/hotkey' && req.method === 'POST') {
    const HOTKEY_ACTIONS = /^(found|foundnext|next|undo|route|hide|areas|task|target|page-(map|dashboard|checklist|platinum|missing|overlay|play))$/;
    const action = new URL(req.url, 'http://x').searchParams.get('action');
    if (!fromThisPc(req) || (req.headers.origin && !sameOrigin(req))) { res.writeHead(403, json).end('{"error":"origin"}'); return true; }
    if (!HOTKEY_ACTIONS.test(action || '')) { res.writeHead(400, json).end('{"error":"action"}'); return true; }
    const sub = new URL(req.url, 'http://x').searchParams.get('sub') || '';          // action=task&sub=<type id>
    if (action === 'task' && !/^[a-z0-9-]{1,48}$/.test(sub)) { res.writeHead(400, json).end('{"error":"sub"}'); return true; }
    sendEvent('hotkey', { action, sub: action === 'task' ? sub : undefined, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
    res.writeHead(200, json).end(JSON.stringify({ ok: true, tabs: evStreams.size })); return true;
  }
  /* GET /api/lan   addresses a phone on the same Wi-Fi can open (empty unless LAN mode is on) */
  if (rel === '/api/lan' && req.method === 'GET') { res.writeHead(200, json).end(JSON.stringify({ lan: LAN, port: PORT, urls: lanUrls() })); return true; }
  if (rel === '/api/progress' && req.method === 'GET') { res.writeHead(200, json).end(JSON.stringify(live)); return true; }
  if (rel === '/api/progress/stream' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write('retry: 2000\n\n');
    if (live) res.write('data: ' + JSON.stringify(live) + '\n\n');
    streams.add(res);
    const ping = setInterval(() => res.write(': ping\n\n'), 25000);
    req.on('close', () => { clearInterval(ping); streams.delete(res); });
    return true;
  }
  if (rel === '/api/progress' && req.method === 'POST') {
    if (!sameOrigin(req)) { res.writeHead(403, json).end('{"error":"origin"}'); return true; }
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 65536) req.destroy(); });
    req.on('end', () => {
      let o; try { o = JSON.parse(body); } catch { res.writeHead(400, json).end('{"error":"json"}'); return; }
      if (!o || typeof o !== 'object' || typeof o.pct !== 'number') { res.writeHead(400, json).end('{"error":"shape"}'); return; }
      /* an older tracker tab (cached code) sends no "focus" field: keep the current task instead of wiping it */
      if (!('focus' in o) && live && live.focus) o.focus = live.focus;
      if (!('track' in o) && live && live.track) o.track = live.track;
      live = { ...o, receivedAt: Date.now() };
      fs.writeFile(LIVE_FILE, JSON.stringify(live), () => {});
      const msg = 'data: ' + JSON.stringify(live) + '\n\n';
      streams.forEach((s) => s.write(msg));
      res.writeHead(204).end();
    });
    return true;
  }
  /* ---------- automatic progress backup ----------
     PUT  /api/backup        the tracker saves everything (progress, your markers, image notes)
     GET  /api/backup        latest backup (or null)
     GET  /api/backup/list   daily snapshots, newest first
     Files: data/backups/latest.json + data/backups/progress-YYYY-MM-DD.json (30 days kept) */
  /* profiles: ?profile=<id> keeps each playthrough's backups apart (main = data/backups, others = data/backups/profiles/<id>) */
  const prof = profileOf(req);
  if (prof === null && /^\/api\/backup(\/list)?$/.test(rel)) { res.writeHead(400, json).end('{"error":"profile"}'); return true; }
  const PDIR = prof === 'main' ? BACKUP_DIR : path.join(BACKUP_DIR, 'profiles', prof || 'main');
  const PURL = prof === 'main' ? 'data/backups/' : 'data/backups/profiles/' + prof + '/';
  if (rel === '/api/backup' && req.method === 'GET') {
    let b = null; try { b = JSON.parse(fs.readFileSync(path.join(PDIR, 'latest.json'), 'utf8')); } catch {}
    res.writeHead(200, json).end(JSON.stringify(b)); return true;
  }
  if (rel === '/api/backup/list' && req.method === 'GET') {
    let files = []; try { files = fs.readdirSync(PDIR).filter((f) => /^progress-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse(); } catch {}
    res.writeHead(200, json).end(JSON.stringify(files.map((f) => ({ file: f, url: PURL + f, size: fs.statSync(path.join(PDIR, f)).size }))));
    return true;
  }
  /* ---------- uploaded screenshots (IndexedDB blobs in the browser) ----------
     GET    /api/backup/images            names already on the server
     PUT    /api/backup/image/<name>      body = JPEG, name = img_<id>.jpg | thumb_<id>.jpg
     DELETE /api/backup/image/<name>
     Files: data/backups/images/<name>, read back as plain static files. */
  if (rel === '/api/backup/images' && req.method === 'GET') {
    let files = []; try { files = fs.readdirSync(IMG_DIR).filter((f) => IMG_NAME.test(f)); } catch {}
    res.writeHead(200, json).end(JSON.stringify(files)); return true;
  }
  const im = rel.match(/^\/api\/backup\/image\/([^/]+)$/);
  if (im && (req.method === 'PUT' || req.method === 'DELETE')) {
    if (!sameOrigin(req) || !IMG_NAME.test(im[1])) { res.writeHead(403, json).end('{"error":"origin"}'); return true; }
    const file = path.join(IMG_DIR, im[1]);
    if (req.method === 'DELETE') { fs.rmSync(file, { force: true }); res.writeHead(204).end(); return true; }
    if (!/^image\/jpeg/.test(req.headers['content-type'] || '')) { res.writeHead(415, json).end('{"error":"type"}'); return true; }
    const chunks = []; let size = 0, tooBig = false;
    req.on('data', (c) => { size += c.length; if (size > 12e6) { tooBig = true; req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
      if (tooBig) return;
      fs.mkdirSync(IMG_DIR, { recursive: true });
      fs.writeFileSync(file, Buffer.concat(chunks));
      res.writeHead(204).end();
    });
    return true;
  }
  if (rel === '/api/backup' && req.method === 'PUT') {
    if (!sameOrigin(req)) { res.writeHead(403, json).end('{"error":"origin"}'); return true; }
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 4e6) req.destroy(); });
    req.on('end', () => {
      let o; try { o = JSON.parse(body); } catch { res.writeHead(400, json).end('{"error":"json"}'); return; }
      if (!o || o.version !== 1 || !o.progress || typeof o.progress.found !== 'object') { res.writeHead(400, json).end('{"error":"shape"}'); return; }
      fs.mkdirSync(PDIR, { recursive: true });
      o.profile = prof;
      /* merge with what the server already has: another browser (or the same browser on another port)
         may have saved progress this one has never seen. Nothing is lost; the newest action per item wins. */
      let prev = null; try { prev = JSON.parse(fs.readFileSync(path.join(PDIR, 'latest.json'), 'utf8')); } catch {}
      if (prev && prev.progress) {
        o.progress = mergeProgress(prev.progress, o.progress);
        if (Array.isArray(prev.userMarkers) || Array.isArray(o.userMarkers)) {
          const byId = new Map();
          (prev.userMarkers || []).forEach((m) => m && m.id && byId.set(m.id, m));
          (o.userMarkers || []).forEach((m) => m && m.id && byId.set(m.id, m));
          o.userMarkers = [...byId.values()];
        }
        for (const k of Object.keys(prev)) if (o[k] == null) o[k] = prev[k];
      }
      const txt = JSON.stringify(o);
      fs.writeFileSync(path.join(PDIR, 'latest.json'), txt);
      fs.writeFileSync(path.join(PDIR, 'progress-' + new Date().toISOString().slice(0, 10) + '.json'), txt);
      const old = fs.readdirSync(PDIR).filter((f) => /^progress-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort().reverse().slice(30);
      old.forEach((f) => fs.rmSync(path.join(PDIR, f), { force: true }));
      res.writeHead(200, json).end(JSON.stringify({ savedAt: o.savedAt, progress: o.progress }));
      sendEvent('sync', { by: String(req.headers['x-client-id'] || '').slice(0, 40), savedAt: o.savedAt, profile: prof });
    });
    return true;
  }
  return false;
}
const BACKUP_DIR = path.join(ROOT, 'data', 'backups');
const IMG_DIR = path.join(BACKUP_DIR, 'images');
/* ?profile=<id>: 'main' when missing, null when invalid */
function profileOf(req) {
  const p = new URL(req.url, 'http://x').searchParams.get('profile');
  if (!p) return 'main';
  return /^[a-z0-9][a-z0-9-]{0,29}$/.test(p) ? p : null;
}
const IMG_NAME = /^(img|thumb)_[a-z0-9]{4,40}\.jpg$/;

function handle(req, res) {
  if (!hostOk(req)) { res.writeHead(403, { 'Content-Type': 'text/plain' }).end('Forbidden host'); return; }
  if (req.url.startsWith('/api/') && api(req, res, new URL(req.url, 'http://x').pathname)) return;
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT + path.sep) && file !== ROOT) { res.writeHead(403).end(); return; }
  /* never serve secrets: dotfiles (.env, .git …) and the PSN token cache */
  if (/(^|[\\/])\./.test(path.relative(ROOT, file)) || /psn-tokens\.json$/i.test(file)) { res.writeHead(403).end(); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found'); return; }
    const etag = `"${st.size}-${st.mtimeMs}"`;
    const isTile = rel.startsWith('/tiles/day/');
    const headers = {
      'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': isTile ? 'public, max-age=31536000, immutable' : 'no-cache',
      'ETag': etag
    };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers).end(); return; }
    /* text files: brotli or gzip, compressed once per file version and kept in memory */
    const ae = String(req.headers['accept-encoding'] || '');
    const enc = /\bbr\b/.test(ae) ? 'br' : /\bgzip\b/.test(ae) ? 'gzip' : null;
    if (enc && COMPRESSIBLE.test(file) && st.size > 1024) {
      const key = file + '|' + st.mtimeMs + '|' + enc;
      let buf = zcache.get(key);
      if (!buf) {
        const raw = fs.readFileSync(file);
        buf = enc === 'br' ? zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }) : zlib.gzipSync(raw, { level: 9 });
        zcache.set(key, buf);
      }
      res.writeHead(200, { ...headers, 'Content-Encoding': enc, 'Vary': 'Accept-Encoding', 'Content-Length': buf.length });
      res.end(req.method === 'HEAD' ? undefined : buf);
      return;
    }
    res.writeHead(200, { ...headers, 'Content-Length': st.size });
    if (req.method === 'HEAD') { res.end(); return; }
    fs.createReadStream(file).pipe(res);
  });
}

let started = false;
const ready = () => {
  if (started) return; started = true;
  console.log(`Serving ${ROOT} on http://localhost:${PORT}` + (LAN ? '  (LAN mode: other devices on your network can connect)' : '  (only this computer)'));
  lanUrls().forEach((u) => console.log(`  on your network: ${u}`));
  psn.start();
};
if (LAN) {
  http.createServer(handle).listen(PORT, ready);
} else {
  /* IPv4 loopback is required; IPv6 loopback is a bonus (some PCs resolve "localhost" to ::1) */
  http.createServer(handle).listen(PORT, '127.0.0.1', ready);
  http.createServer(handle).on('error', () => {}).listen(PORT, '::1');
}
