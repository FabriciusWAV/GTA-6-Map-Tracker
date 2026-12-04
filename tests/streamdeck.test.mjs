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
  focusRef: { kind: 'sub', id: 'stunts' }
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
    const img = await sd.wait((m) => m.event === 'setImage' && m.context === 'K1' && Buffer.from(m.payload.image.split(',')[1], 'base64').toString().includes('24 / 300'), 8000);
    assert.ok(img);
    sd.send({ event: 'keyDown', context: 'K1', action: 'com.vimap.tracker.type' });
    sd.send({ event: 'keyDown', context: 'K2', action: 'com.vimap.tracker.action' });
    const t0 = Date.now(); while (presses.length < 2 && Date.now() - t0 < 4000) await new Promise((r) => setTimeout(r, 50));
    assert.deepEqual(presses.map((p) => p.url).sort(), ['/api/hotkey?action=foundnext', '/api/hotkey?action=task&sub=stunts']);
    assert.ok(presses.every((p) => !p.origin), 'no Origin header, so the real server accepts it');
    assert.ok(!sd.got.some((m) => m.event === 'showAlert'), 'no alert on success');
  } finally {
    child.kill(); tracker.closeAllConnections(); tracker.close(); sd.server.close();
  }
});
