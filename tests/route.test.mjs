import test from 'node:test';
import assert from 'node:assert/strict';
import { load, DATA } from './harness.mjs';

const ctx = load([...DATA, 'js/util.js', 'js/store.js', 'js/data.js']);
ctx.App.Map = { leaflet: () => null, fromLL: () => ({ x: 0, y: 0 }), toLL: () => null };
const fs = await import('node:fs');
const vm = await import('node:vm');
vm.runInContext(fs.readFileSync(new URL('../js/route.js', import.meta.url), 'utf8'), ctx);
const order = ctx.App.Route.order;

const len = (from, list) => { let d = 0, p = from; for (const i of list) { d += Math.hypot(i.world.x - p.x, i.world.y - p.y); p = i.world; } return d; };
const pt = (id, x, y) => ({ id, world: { x, y } });

test('route: visits every point exactly once', () => {
  const pts = Array.from({ length: 25 }, (_, i) => pt('p' + i, (i * 7919) % 1000, (i * 104729) % 1000));
  const r = order({ x: 0, y: 0 }, pts);
  assert.equal(r.length, pts.length);
  assert.equal(new Set(r.map((p) => p.id)).size, pts.length);
});

test('route: points on a line are visited in order', () => {
  const pts = [pt('c', 300, 0), pt('a', 100, 0), pt('d', 400, 0), pt('b', 200, 0)];
  assert.deepEqual(Array.from(order({ x: 0, y: 0 }, pts), (p) => p.id), ['a', 'b', 'c', 'd']);
});

test('route: 2-opt is never longer than plain nearest neighbour', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 30; n++) {
    const pts = Array.from({ length: 15 }, (_, i) => pt('p' + i, rnd() * 5000, rnd() * 5000));
    const from = { x: rnd() * 5000, y: rnd() * 5000 };
    let pos = from; const left = pts.slice(), nn = [];
    while (left.length) { let bi = 0, bd = Infinity; left.forEach((p, i) => { const d = Math.hypot(p.world.x - pos.x, p.world.y - pos.y); if (d < bd) { bd = d; bi = i; } }); const p = left.splice(bi, 1)[0]; nn.push(p); pos = p.world; }
    assert.ok(len(from, order(from, pts)) <= len(from, nn) + 1e-6);
  }
});

test('route: empty input gives an empty route', () => {
  assert.deepEqual([...order({ x: 0, y: 0 }, [])], []);
});

test('pathLen: the shortest open path, whichever end it starts from', () => {
  const pts = [pt('c', 300, 0), pt('a', 0, 0), pt('d', 400, 0), pt('b', 100, 0)];
  assert.equal(ctx.App.Route.pathLen(pts), 400);
  assert.equal(ctx.App.Route.pathLen([]), 0);
  assert.equal(ctx.App.Route.pathLen([pt('x', 5, 5)]), 0);
});

test('pickShortest: finished sets stay, the shortest of the rest fill up to what is needed', () => {
  const sets = [{ name: 'long', len: 48000 }, { name: 'done', done: true, len: 0 }, { name: 'short', len: 25000 }, { name: 'mid', len: 30000 }];
  assert.deepEqual([...ctx.App.Route.pickShortest(sets, 3)], ['done', 'short', 'mid']);
  assert.deepEqual([...ctx.App.Route.pickShortest(sets, 1)], ['done']);
});

test('Collectible Cards: the real sets, 15 shortest are picked from 18', () => {
  const cards = [...ctx.GTA_MARKERS].filter((m) => m.subcategory === 'collectible-cards');
  const by = {};
  for (const m of cards) (by[m.set] = by[m.set] || []).push(m);
  const sets = Object.keys(by).map((name) => ({ name, len: ctx.App.Route.pathLen(by[name]) }));
  assert.equal(sets.length, 18);
  const keep = [...ctx.App.Route.pickShortest(sets, 15)];
  assert.equal(keep.length, 15);
  assert.ok(keep.includes('B.A.M. Backyard Wrestling'));
});
