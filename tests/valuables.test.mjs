import test from 'node:test';
import assert from 'node:assert/strict';
import { load, DATA } from './harness.mjs';

const ctx = load([...DATA, 'data/safe-codes.js', 'js/util.js', 'js/valuables.js']);
const V = ctx.App.Valuables;
const J = (x) => JSON.parse(JSON.stringify(x));
const ops = ctx.GTA_IGN_MARKERS.filter((m) => m.subcategory === 'illegal-operations');
const op = (name) => ops.find((m) => m.name === name);

test('split pulls security and the valuables out of the description', () => {
  const s = V.split('Security: High  \n\nKey Valuables:\n- Safe\n- Gutterball Moreland 850 Shotgun');
  assert.equal(s.security, 'High');
  assert.deepEqual(J(s.lines), ['Safe', 'Gutterball Moreland 850 Shotgun']);
  assert.equal(s.text, '');
  assert.deepEqual(J(V.split('Just a place').lines), []);
});

test('safes get their IGN name and code; the rest is sorted by kind', () => {
  const r = J(V.list(op('Kingpin Bowling')));
  assert.equal(r.security, 'High');
  assert.deepEqual(r.rows.map((x) => x.k + ': ' + x.name + (x.code ? ' ' + x.code : '')),
    ['safe: Office Safe 0300', 'weapon: Gutterball Moreland 850 Shotgun', "watch: Crowex Octane 'Orca' Watch"]);
  const b = J(V.list(op('Brooks Boatworks'))).rows.filter((x) => x.k === 'safe');
  assert.deepEqual(b.map((x) => x.name + ':' + (x.code || '-')), ['Office Safe:6823', 'Warehouse Safe:6823']);
  const v = J(V.list(op('Vespucci Mansion'))).rows.filter((x) => x.k === 'safe');
  assert.ok(v.length && v.every((x) => !x.code && x.open === 'break'), 'Vespucci armory safes: break open');
  assert.equal(J(V.list(op('Saber Shipping Yard'))).rows[0].code, '8046');
});

test('every gang operation: one named safe per "Safe" line, every code points at a real safe', () => {
  for (const m of ops) {
    const listed = (m.description.match(/^- Safe\s*$/gm) || []).length;
    assert.equal((m.safes || []).length, listed, m.name);
  }
  const ids = new Set(ops.flatMap((m) => (m.safes || []).map((s) => s.id)));
  for (const id of Object.keys(ctx.GTA_SAFE_CODES)) assert.ok(ids.has(id), id);
});
