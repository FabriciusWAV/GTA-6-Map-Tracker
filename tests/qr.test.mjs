/* Reads each QR code back (format bits, unmasking, zig-zag, de-interleaving) and checks
   that the Reed–Solomon syndromes are zero and the payload is the input text. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './harness.mjs';

const { App } = load(['js/util.js', 'js/qr.js']);

function gmul(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
function gpow(e) { let r = 1; for (let i = 0; i < e; i++) r = gmul(r, 2); return r; }
const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22], NB = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5];
const raw = (v) => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };
const MASKS = [(x, y) => (x + y) % 2 == 0, (x, y) => y % 2 == 0, (x) => x % 3 == 0, (x, y) => (x + y) % 3 == 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 == 0,
  (x, y) => x * y % 2 + x * y % 3 == 0, (x, y) => (x * y % 2 + x * y % 3) % 2 == 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 == 0];

function readBack(m) {
  const size = m.length, ver = (size - 17) / 4, g = (x, y) => (m[y][x] ? 1 : 0);
  let fb = 0; for (let i = 0; i <= 5; i++) fb |= g(8, i) << i; fb |= g(8, 7) << 6; fb |= g(8, 8) << 7; fb |= g(7, 8) << 8; for (let i = 9; i < 15; i++) fb |= g(14 - i, 8) << i;
  let fb2 = 0; for (let i = 0; i < 8; i++) fb2 |= g(size - 1 - i, 8) << i; for (let i = 8; i < 15; i++) fb2 |= g(8, size - 15 + i) << i;
  const f = fb ^ 0x5412, mask = (f >> 10) & 7;
  let rem = f >> 10; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const fn = [...Array(size)].map(() => Array(size).fill(false)), mark = (x, y) => { if (x >= 0 && y >= 0 && x < size && y < size) fn[y][x] = true; };
  for (let i = 0; i < size; i++) { mark(6, i); mark(i, 6); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) mark(cx + dx, cy + dy);
  if (ver > 1) { const na = Math.floor(ver / 7) + 2, step = Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2, pos = [6]; for (let p = size - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
    pos.forEach((ay, i) => pos.forEach((ax, j) => { if ((i == 0 && j == 0) || (i == 0 && j == na - 1) || (i == na - 1 && j == 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) mark(ax + dx, ay + dy); })); }
  for (let i = 0; i < 9; i++) { mark(8, i); mark(i, 8); } for (let i = 0; i < 8; i++) { mark(size - 1 - i, 8); mark(8, size - 1 - i); }
  if (ver >= 7) for (let i = 0; i < 18; i++) { const a = size - 11 + i % 3, b = Math.floor(i / 3); mark(a, b); mark(b, a); }
  const bits = [];
  for (let right = size - 1; right >= 1; right -= 2) { if (right == 6) right = 5; for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++) { const x = right - j, up = ((right + 1) & 2) == 0, y = up ? size - 1 - v : v; if (!fn[y][x]) bits.push((m[y][x] ^ MASKS[mask](x, y)) ? 1 : 0); } }
  const total = Math.floor(raw(ver) / 8), cw = []; for (let i = 0; i < total; i++) { let b = 0; for (let k = 0; k < 8; k++) b = (b << 1) | bits[i * 8 + k]; cw.push(b); }
  const nb = NB[ver], el = ECC[ver], nShort = nb - total % nb, shortLen = Math.floor(total / nb);
  const dlen = [...Array(nb)].map((_, i) => shortLen + (i < nShort ? 0 : 1) - el), blocks = [...Array(nb)].map(() => []);
  let k = 0; for (let i = 0; i < Math.max(...dlen); i++) for (let j = 0; j < nb; j++) if (i < dlen[j]) blocks[j].push(cw[k++]);
  for (let i = 0; i < el; i++) for (let j = 0; j < nb; j++) blocks[j].push(cw[k++]);
  let rsOk = true; blocks.forEach((b) => { for (let r = 0; r < el; r++) { let s = 0; const a = gpow(r); for (const c of b) s = gmul(s, a) ^ c; if (s !== 0) rsOk = false; } });
  const data = [].concat(...blocks.map((b, j) => b.slice(0, dlen[j]))), db = []; data.forEach((b) => { for (let i = 7; i >= 0; i--) db.push((b >> i) & 1); });
  const rd = (o, n) => { let v = 0; for (let i = 0; i < n; i++) v = (v << 1) | db[o + i]; return v; };
  const len = rd(4, 8), bytes = []; for (let i = 0; i < len; i++) bytes.push(rd(12 + i * 8, 8));
  return { formatOk: ((f >> 10) << 10 | rem) === f && fb === fb2 && (f >> 13) === 0, mode: rd(0, 4), rsOk, text: Buffer.from(bytes).toString('utf8') };
}

for (const text of ['http://192.168.1.20:5173/#play', 'A', 'http://10.0.0.123:5173/#play?x=1234567890', 'x'.repeat(60), 'é ø å 🎮', 'y'.repeat(150)]) {
  test('qr: ' + text.slice(0, 40), () => {
    const r = readBack(App.QR.encode(text));
    assert.ok(r.formatOk, 'format information');
    assert.equal(r.mode, 4, 'byte mode');
    assert.ok(r.rsOk, 'Reed–Solomon');
    assert.equal(r.text, text);
  });
}

test('qr: too long text is refused', () => { assert.throws(() => App.QR.encode('z'.repeat(400))); });
