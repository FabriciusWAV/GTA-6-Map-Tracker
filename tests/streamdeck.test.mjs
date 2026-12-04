/* Stream Deck plugin: key drawing + an end-to-end run against a fake
   Stream Deck app (WebSocket) and a fake tracker server (SSE + hotkey). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import http from 'node:http';
import net from 'node:net';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN = path.join(here, '..', 'tools', 'streamdeck', 'com.vimap.tracker.sdPlugin', 'bin');
const R = createRequire(import.meta.url)(path.join(PLUGIN, 'render.js'));

const LIVE = {
  pct: 80, trophies: { done: 39, total: 55, platinum: false },
  cats: [{ id: 'stunts', name: 'Stunts <&>', group: 'Exploration', cur: 24, max: 300, color: '#24272e', fg: '#efb54d',
           glyph: '<svg class="gl" viewBox="0 0 24 24" fill="currentColor"><path d="M2 20 18 12v8Z"/></svg>' }],
  focus: { kind: 'sub', title: 'Stunts', cur: 24, max: 300, curText: '24', maxText: '300', icon: { color: '#24272e', fg: '#efb54d', svg: '' } },
  focusRef: { kind: 'sub', id: 'stunts' },
  target: { id: 'ign-1', name: 'The Wash Haus Knife Flight', sub: 'stunts', why: 'Next stop', dist: 420, distText: '420 m', bearing: 90, stop: 3, stops: 10 }
};

test('type key shows name, count and escapes text', () => {
  const svg = R.typeKey(LIVE.cats[0]);
  assert.match(svg, /24 \/ 300/);
  assert.match(svg, /Stunts &lt;&amp;&gt;/);
  assert.ok(!/<svg[^>]*>[^]*<svg/.test(svg), 'no nested <svg> (Stream Deck renders plain SVG)');
  assert.match(svg, /fill="#efb54d"/);
});

test('action keys: task-aware and plain', () => {
  assert.match(R.actionKey('foundnext', LIVE), /Found \+ next/);
  assert.match(R.actionKey('foundnext', LIVE), /24 \/ 300/);
  assert.match(R.actionKey('page-missing', LIVE), /Missing/);
  assert.match(R.actionKey('next', { cats: [] }), /no current task/);
  assert.match(R.overallKey(LIVE), /80%/);
  assert.match(R.overallKey(null), /tracker/);
  assert.match(R.dataUri('<svg/>'), /^data:image\/svg\+xml;base64,/);
});

test('next target, trophy card and ring', () => {
  const svg = R.targetKey(LIVE);
  assert.match(svg, /420 m/); assert.match(svg, /Stop 3 \/ 10/); assert.match(svg, /rotate\(90 12 12\)/);
  assert.match(R.targetKey({ cats: [] }), /pin a task first/);
  const tr = R.trophyKey({ name: 'A very long trophy name here', type: 'gold' });
  assert.match(tr, /Gold/); assert.match(tr, /#d9ac4f/);
  assert.deepEqual(R.wrap2('Grand Theft Auto VI Platinum', 16), ['Grand Theft Auto', 'VI Platinum']);
  assert.match(R.ring(R.overallKey(LIVE), '#fff'), /stroke-width="7"\/><\/svg>$/);
});

test('ready-made profiles are valid zips with the plugin\'s actions', async () => {
  const { buildProfile, LAYOUTS } = await import('../scripts/build-streamdeck-profiles.mjs');
  for (const id of Object.keys(LAYOUTS)) {
    const z = buildProfile(id);
    assert.equal(z.readUInt32LE(0), 0x04034b50);
    assert.equal(z.readUInt32LE(z.length - 22), 0x06054b50);
    const names = [], jsons = [];
    for (let o = 0; z.readUInt32LE(o) === 0x04034b50;) {
      const nl = z.readUInt16LE(o + 26), sz = z.readUInt32LE(o + 18);
      names.push(z.slice(o + 30, o + 30 + nl).toString()); jsons.push(JSON.parse(z.slice(o + 30 + nl, o + 30 + nl + sz).toString()));
      o += 30 + nl + sz;
    }
    assert.match(names[0], /^[0-9a-f-]{36}\.sdProfile\/manifest\.json$/);
    assert.match(names[1], /\.sdProfile\/Profiles\/[0-9A-F-]{36}\/manifest\.json$/);
    const keys = jsons[1].Controllers[0].Actions;
    assert.equal(Object.keys(keys).length, Object.keys(LAYOUTS[id].keys).length);
    assert.ok(Object.values(keys).every((a) => a.UUID.startsWith('com.vimap.tracker.') && a.Plugin.UUID === 'com.vimap.tracker'));
    assert.equal(jsons[0].Pages.Pages[0], names[1].split('/')[2].toLowerCase());
  }
});

/* ---------- end to end ---------- */
function fakeStreamDeck() {
  const got = [], waiters = [];
  let client = null;
  const server = net.createServer((sock) => {
    client = sock; let buf = Buffer.alloc(0), up = false;
    sock.on('error', () => {});
    sock.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      if (!up) {
        const i = buf.indexOf('\r\n\r\n'); if (i < 0) return;
        const k = /Sec-WebSocket-Key: (.+)/i.exec(buf.slice(0, i).toString())[1].trim();
        const acc = crypto.createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
        sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
        buf = buf.slice(i + 4); up = true;
      }
      for (;;) {
        if (buf.length < 2) return;
        let len = buf[1] & 127, off = 2;
        if (len === 126) { len = buf.readUInt16BE(2); off = 4; } else if (len === 127) { len = Number(buf.readBigUInt64BE(2)); off = 10; }
        if (buf.length < off + 4 + len) return;
        const mask = buf.slice(off, off + 4), p = Buffer.from(buf.slice(off + 4, off + 4 + len));
        for (let j = 0; j < p.length; j++) p[j] ^= mask[j & 3];
        buf = buf.slice(off + 4 + len);
        const m = JSON.parse(p.toString()); got.push(m);
        waiters.slice().forEach((w) => { if (w.pred(m)) { waiters.splice(waiters.indexOf(w), 1); w.res(m); } });
      }
    });
  });
  function send(o) {
    const p = Buffer.from(JSON.stringify(o)); let h;
    if (p.length < 126) h = Buffer.from([0x81, p.length]); else { h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(p.length, 2); }
    client.write(Buffer.concat([h, p]));
  }
  function wait(pred, ms = 4000) {
    const hit = got.find(pred); if (hit) return Promise.resolve(hit);
    return new Promise((res, rej) => { const w = { pred, res }; waiters.push(w); setTimeout(() => rej(new Error('timeout waiting')), ms); });
  }
  return { server, send, wait, got };
}

test('plugin registers, draws keys from the live feed and presses call the tracker', async () => {
  const presses = [];
  const tracker = http.createServer((req, res) => {
    if (req.url === '/api/progress/stream') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      res.write('event: trophy\ndata: {"name":"ignored"}\n\n');
      res.write('data: ' + JSON.stringify(LIVE) + '\n\n');
      setTimeout(() => res.write('event: trophy\ndata: {"name":"Cunning Stunts","type":"silver"}\n\n'), 600);
      return;
    }
    if (req.url.startsWith('/api/hotkey') && req.method === 'POST') {
      presses.push({ url: req.url, origin: req.headers.origin });
      res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"ok":true,"tabs":1}'); return;
    }
    res.writeHead(404).end();
  });
  await new Promise((r) => tracker.listen(0, '127.0.0.1', r));
  const sd = fakeStreamDeck();
  await new Promise((r) => sd.server.listen(0, '127.0.0.1', r));
  const child = spawn(process.execPath, [path.join(PLUGIN, 'plugin.js'), '-port', String(sd.server.address().port), '-pluginUUID', 'PLUG', '-registerEvent', 'registerPlugin', '-info', '{}'], { stdio: 'ignore' });
  try {
    await sd.wait((m) => m.event === 'registerPlugin' && m.uuid === 'PLUG');
    await sd.wait((m) => m.event === 'getGlobalSettings');
    sd.send({ event: 'didReceiveGlobalSettings', payload: { settings: { port: tracker.address().port } } });
    sd.send({ event: 'willAppear', action: 'com.vimap.tracker.type', context: 'K1', payload: { settings: { sub: 'stunts' } } });
    sd.send({ event: 'willAppear', action: 'com.vimap.tracker.action', context: 'K2', payload: { settings: { action: 'foundnext' } } });
    sd.send({ event: 'willAppear', action: 'com.vimap.tracker.target', context: 'K3', payload: { settings: {} } });
    sd.send({ event: 'willAppear', action: 'com.vimap.tracker.overall', context: 'K4', payload: { settings: {} } });
    const img64 = (m) => Buffer.from(m.payload.image.split(',')[1], 'base64').toString();
    await sd.wait((m) => m.event === 'setImage' && m.context === 'K3' && img64(m).includes('420 m'), 8000);
    await sd.wait((m) => m.event === 'setImage' && m.context === 'K4' && img64(m).includes('Cunning Stunts'), 8000);
    await sd.wait((m) => m.event === 'setImage' && m.context === 'K1' && img64(m).includes('#b9c0c9'), 8000);   // silver ring
    const img = await sd.wait((m) => m.event === 'setImage' && m.context === 'K1' && Buffer.from(m.payload.image.split(',')[1], 'base64').toString().includes('24 / 300'), 8000);
    assert.ok(img);
    sd.send({ event: 'keyDown', context: 'K1', action: 'com.vimap.tracker.type' });
    sd.send({ event: 'keyDown', context: 'K2', action: 'com.vimap.tracker.action' });
    sd.send({ event: 'keyDown', context: 'K3', action: 'com.vimap.tracker.target' });
    const t0 = Date.now(); while (presses.length < 3 && Date.now() - t0 < 4000) await new Promise((r) => setTimeout(r, 50));
    assert.deepEqual(presses.map((p) => p.url).sort(), ['/api/hotkey?action=foundnext', '/api/hotkey?action=target', '/api/hotkey?action=task&sub=stunts']);
    assert.ok(presses.every((p) => !p.origin), 'no Origin header, so the real server accepts it');
    assert.ok(!sd.got.some((m) => m.event === 'showAlert'), 'no alert on success');
  } finally {
    child.kill(); tracker.closeAllConnections(); tracker.close(); sd.server.close();
  }
});
