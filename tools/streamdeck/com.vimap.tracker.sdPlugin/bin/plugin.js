/* ==========================================================================
   VI MAP TRACKER – Stream Deck plugin (no dependencies)
   - talks to the Stream Deck app over its local WebSocket (tiny client below,
     so it runs on the app's built-in Node.js without npm packages)
   - listens to the tracker's live summary: GET /api/progress/stream
   - key presses call POST /api/hotkey?action=… on the tracker server
   Server: http://127.0.0.1:<port>, port 5173 unless changed in a key's settings.
   ========================================================================== */
'use strict';
const net = require('net'), crypto = require('crypto'), fs = require('fs'), path = require('path');
const R = require('./render.js');

const LOG = path.join(__dirname, '..', 'plugin.log');
function log() {
  const line = new Date().toISOString() + ' ' + Array.from(arguments).map((a) => typeof a === 'string' ? a : JSON.stringify(a)).join(' ') + '\n';
  try { if (fs.existsSync(LOG) && fs.statSync(LOG).size > 200000) fs.writeFileSync(LOG, ''); fs.appendFileSync(LOG, line); } catch (e) {}
}

/* ---------- launch arguments: -port 28196 -pluginUUID … -registerEvent registerPlugin -info {…} ---------- */
const args = {};
for (let i = 2; i < process.argv.length - 1; i++) if (process.argv[i][0] === '-') args[process.argv[i].slice(1)] = process.argv[i + 1];

/* ---------- minimal WebSocket client (RFC 6455, text frames) ---------- */
function wsConnect(port, h) {
  const keyB64 = crypto.randomBytes(16).toString('base64');
  const sock = net.connect(port, '127.0.0.1', () => sock.write(
    'GET / HTTP/1.1\r\nHost: 127.0.0.1:' + port + '\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ' + keyB64 + '\r\nSec-WebSocket-Version: 13\r\n\r\n'));
  let buf = Buffer.alloc(0), open = false, parts = [];
  function frame(payload, op) {
    const p = Buffer.from(payload), mask = crypto.randomBytes(4); let head;
    if (p.length < 126) head = Buffer.from([0x80 | op, 0x80 | p.length]);
    else if (p.length < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | op; head[1] = 0x80 | 126; head.writeUInt16BE(p.length, 2); }
    else { head = Buffer.alloc(10); head[0] = 0x80 | op; head[1] = 0x80 | 127; head.writeBigUInt64BE(BigInt(p.length), 2); }
    for (let j = 0; j < p.length; j++) p[j] ^= mask[j & 3];
    sock.write(Buffer.concat([head, mask, p]));
  }
  sock.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    if (!open) {
      const i = buf.indexOf('\r\n\r\n'); if (i < 0) return;
      if (!/ 101 /.test(buf.slice(0, i).toString().split('\r\n')[0])) { log('ws handshake refused'); sock.destroy(); return; }
      buf = buf.slice(i + 4); open = true; h.open();
    }
    for (;;) {
      if (buf.length < 2) return;
      const b0 = buf[0], b1 = buf[1]; let len = b1 & 127, off = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      let mask = null; if (b1 & 128) { if (buf.length < off + 4) return; mask = buf.slice(off, off + 4); off += 4; }
      if (buf.length < off + len) return;
      let p = Buffer.from(buf.slice(off, off + len)); buf = buf.slice(off + len);
      if (mask) for (let j = 0; j < p.length; j++) p[j] ^= mask[j & 3];
      const op = b0 & 15;
      if (op === 8) { sock.end(); return; }
      if (op === 9) { frame(p, 10); continue; }
      if (op === 10) continue;
      parts.push(p);
      if (b0 & 128) { const msg = Buffer.concat(parts).toString('utf8'); parts = []; h.message(msg); }
    }
  });
  sock.on('error', (e) => log('ws error', e.message));
  sock.on('close', () => h.close());
  return { send: (obj) => { if (open) frame(JSON.stringify(obj), 1); } };
}

/* ---------- state ---------- */
const keys = new Map();            // context -> { action, settings }
let global = { port: 5173 }, live = null, online = false;
let flash = null;                  // { trophy, until, ringUntil } while a new trophy is shown
const base = () => 'http://127.0.0.1:' + (parseInt(global.port, 10) || 5173);
const kind = (uuid) => uuid.split('.').pop();       // action | type | overall

let sd = null;
function send(event, context, payload) { sd && sd.send(Object.assign({ event: event, context: context }, payload !== undefined ? { payload: payload } : {})); }

function draw(context) {
  const k = keys.get(context); if (!k) return;
  const s = k.settings || {}, off = !online;
  let svg; const now = Date.now(), t = kind(k.action);
  if (flash && t === 'overall' && now < flash.until) svg = R.trophyKey(flash.trophy);
  else if (t === 'type') svg = R.typeKey(live && (live.cats || []).find((c) => c.id === s.sub), off || !live);
  else if (t === 'overall') svg = R.overallKey(online ? live : null, off);
  else if (t === 'target') svg = R.targetKey(online ? live : null, off);
  else svg = R.actionKey(s.action || 'found', live, off);
  /* trophy: every key pulses a ring in the trophy's colour for a moment */
  if (flash && now < flash.ringUntil && Math.floor((now - flash.at) / 350) % 2 === 0) svg = R.ring(svg, R.GRADE[String(flash.trophy.type || '').toLowerCase()] || R.GRADE.gold);
  if (k.last === svg) return;                       // unchanged: don't resend
  k.last = svg;
  send('setImage', context, { image: R.dataUri(svg), target: 0 });
}
function drawAll() { keys.forEach((_, c) => draw(c)); }

/* ---------- key presses ---------- */
async function press(context) {
  const k = keys.get(context); if (!k) return;
  const s = k.settings || {}, t = kind(k.action);
  let q;
  if (t === 'type') { if (!s.sub) { send('showAlert', context); return; } q = 'action=task&sub=' + encodeURIComponent(s.sub); }
  else if (t === 'overall') { if (flash && Date.now() < flash.until) { flash.until = 0; drawAll(); return; } q = 'action=' + encodeURIComponent(s.press || 'page-dashboard'); }
  else if (t === 'target') q = 'action=target';
  else q = 'action=' + encodeURIComponent(s.action || 'found');
  try {
    const r = await fetch(base() + '/api/hotkey?' + q, { method: 'POST' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.tabs) { send('showAlert', context); log('press', q, r.status, j); }
  } catch (e) { send('showAlert', context); log('press failed', q, e.message); }
}

/* ---------- live summary from the tracker (Server-Sent Events) ---------- */
let abort = null;
async function listen() {
  for (;;) {
    abort = new AbortController();
    try {
      const r = await fetch(base() + '/api/progress/stream', { signal: abort.signal });
      if (!r.ok || !r.body) throw new Error('HTTP ' + r.status);
      online = true; log('connected to', base()); drawAll();
      const rd = r.body.getReader(), dec = new TextDecoder(); let t = '';
      for (;;) {
        const x = await rd.read(); if (x.done) break;
        t += dec.decode(x.value, { stream: true });
        let i;
        while ((i = t.indexOf('\n\n')) >= 0) {
          const block = t.slice(0, i); t = t.slice(i + 2);
          if (/^event:\s*trophy/m.test(block)) { trophy(block); continue; }
          if (/^event:/m.test(block)) continue;      // other named events don't matter here
          const data = block.split('\n').filter((l) => l.indexOf('data:') === 0).map((l) => l.slice(5).trim()).join('\n');
          if (!data) continue;
          try { live = JSON.parse(data); drawAll(); sendLists(); } catch (e) {}
        }
      }
    } catch (e) { if (online) log('disconnected', e.message); }
    if (online) { online = false; drawAll(); }
    await new Promise((res) => setTimeout(res, 3000));
  }
}

/* a new PlayStation trophy: rings pulse ~2.5 s, Completion keys show it 12 s (press to dismiss) */
function trophy(block) {
  let t; try { t = JSON.parse(block.split('\n').filter((l) => l.indexOf('data:') === 0).map((l) => l.slice(5).trim()).join('\n')); } catch (e) { return; }
  const now = Date.now(); flash = { trophy: t, at: now, ringUntil: now + 2500, until: now + 12000 };
  log('trophy', t.name);
  const tick = setInterval(() => { drawAll(); if (Date.now() > flash.ringUntil + 400) clearInterval(tick); }, 350);
  setTimeout(drawAll, 12100);
}

/* the settings panel needs the list of types */
const piOpen = new Map();          // context -> action uuid
function sendLists() {
  piOpen.forEach((action, context) => send('sendToPropertyInspector', context, {
    online: online, port: global.port,
    cats: (live && live.cats || []).map((c) => ({ id: c.id, name: c.name, group: c.group, cur: c.cur, max: c.max })),
    actions: Object.keys(R.ACTIONS).map((id) => ({ id: id, label: R.ACTIONS[id].label }))
  }));
}

/* ---------- Stream Deck events ---------- */
function onMessage(raw) {
  let m; try { m = JSON.parse(raw); } catch (e) { return; }
  const c = m.context;
  switch (m.event) {
    case 'willAppear': keys.set(c, { action: m.action, settings: (m.payload && m.payload.settings) || {} }); draw(c); break;
    case 'willDisappear': keys.delete(c); piOpen.delete(c); break;
    case 'didReceiveSettings': if (keys.has(c)) { keys.get(c).settings = m.payload.settings || {}; keys.get(c).last = null; draw(c); } break;
    case 'keyDown': press(c); break;
    case 'propertyInspectorDidAppear': piOpen.set(c, m.action); sendLists(); break;
    case 'propertyInspectorDidDisappear': piOpen.delete(c); break;
    case 'didReceiveGlobalSettings': {
      const g = (m.payload && m.payload.settings) || {}, oldPort = global.port;
      global = Object.assign({ port: 5173 }, g);
      if (String(oldPort) !== String(global.port)) { log('port', global.port); if (abort) abort.abort(); }
      break;
    }
    case 'sendToPlugin': if (m.payload && m.payload.refresh) sendLists(); break;
  }
}

function start() {
  if (!args.port || !args.pluginUUID) { log('missing launch arguments', process.argv.slice(2)); process.exit(1); }
  sd = wsConnect(+args.port, {
    open: () => { sd.send({ event: args.registerEvent, uuid: args.pluginUUID }); send('getGlobalSettings', args.pluginUUID); log('registered'); },
    message: onMessage,
    close: () => { log('Stream Deck closed the connection'); process.exit(0); }
  });
  listen();
}
start();
