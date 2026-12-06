/* Data health: the shipped marker data must agree with itself and with the game's totals,
   so a new IGN import can't quietly add duplicates or drop a type.
   Game totals checked against community guides on 2026-12-06 (see PHASE-PLAN.md, 8.2). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { load, DATA } from './harness.mjs';

const ctx = load(DATA);
const subs = ctx.GTA_CONFIG.categories.flatMap((c) => c.subs.map((s) => ({ ...s, category: c.id })));
const subById = new Map(subs.map((s) => [s.id, s]));
const markers = [...ctx.GTA_MARKERS];         // data/community-markers.js adds the IGN markers (or the older community set) to it
const counted = markers.filter((m) => !m.extra);   // extra = on the map, not part of 100%
const reqs = ctx.GTA_COMPLETION.groups.flatMap((g) => g.items);
/* types counted by title, where several markers are copies of one thing (magazines) */
const anySets = new Set(reqs.filter((r) => r.setsOf && r.setAny).map((r) => r.setsOf));

/* Types with more markers on the map than the game has, and why. Remove an entry once it is sorted out. */
const MORE_THAN_GAME = {};

/* requirements that count something else than the markers of their type */
const OTHER_UNIT = { 'c-kenton': '7 Kenton sets in the game, 8 shipwrecks on the map' };

test('every marker has a unique id, a known type and a position', () => {
  const seen = new Set();
  for (const m of markers) {
    assert.ok(m.id && !seen.has(m.id), 'duplicate or missing id: ' + m.id);
    seen.add(m.id);
    assert.ok(subById.has(m.subcategory), m.id + ': unknown type ' + m.subcategory);
    const w = m.world, c = m.coords || (m.x != null ? { x: m.x, y: m.y } : null);
    assert.ok((w && Number.isFinite(w.x) && Number.isFinite(w.y)) || (c && Number.isFinite(+c.x) && Number.isFinite(+c.y)) || m.approx || m.near,
      m.id + ': no position');
  }
});

test('no type has more markers than the game has (unless listed with a reason)', () => {
  const n = {};
  for (const s of subs) {
    const list = counted.filter((m) => m.subcategory === s.id);
    n[s.id] = anySets.has(s.id) ? new Set(list.map((m) => m.set)).size : list.length;
  }
  const bad = [];
  for (const s of subs) {
    if (s.total == null || !n[s.id]) continue;
    if (MORE_THAN_GAME[s.id]) { if (n[s.id] <= s.total) bad.push(s.id + ' is fixed now: remove it from MORE_THAN_GAME'); continue; }
    if (n[s.id] > s.total) bad.push(s.id + ': ' + n[s.id] + ' on the map, but the game has ' + s.total);
  }
  assert.deepEqual(bad, []);
});

test('the 100% checklist and the map agree on how many of each type exist', () => {
  const bad = [];
  for (const r of reqs) {
    if (!r.sub) continue;
    const ss = [r.sub, ...(r.also || [])].map((id) => subById.get(id));
    if (ss.some((s) => !s)) { bad.push(r.id + ': unknown type in ' + [r.sub, ...(r.also || [])]); continue; }
    if (r.setsOf || OTHER_UNIT[r.id]) continue;          // counts sets (checked below) or another unit
    if (ss.some((s) => s.total == null)) continue;
    const total = ss.reduce((a, s) => a + s.total, 0);
    if (r.total != null && r.total !== total) bad.push(r.id + ': ' + r.total + ' in completion.js, ' + total + ' in config.js');
    if (r.target > total) bad.push(r.id + ': needs ' + r.target + ' of ' + total);
  }
  assert.deepEqual(bad, []);
});

test('set requirements: every marker of the type is in a set, and the sets add up', () => {
  for (const r of reqs.filter((x) => x.setsOf)) {
    const list = counted.filter((m) => m.subcategory === r.setsOf);
    assert.ok(list.length, r.id + ': no markers');
    assert.deepEqual([...list.filter((m) => !m.set).map((m) => m.id)], [], r.id + ': markers without a set');
    const sets = new Set(list.map((m) => m.set));
    if (r.setAny) { assert.ok(sets.size <= r.total, r.id + ': ' + sets.size + ' titles on the map, ' + r.total + ' in the game'); continue; }
    if (r.total != null) assert.equal(sets.size, r.total, r.id + ': sets on the map');
    assert.ok(r.target <= sets.size, r.id + ': needs ' + r.target + ' of ' + sets.size + ' sets');
  }
});

test('markers outside 100% say why, and are only the known ones', () => {
  const extra = markers.filter((m) => m.extra);
  assert.deepEqual(extra.map((m) => m.name + ': ' + m.extra), ['Illegal Goods Store: Ultimate Edition bonus – not needed for 100%']);
});

test('retired markers are only old own markers, never shipped data', () => {
  const shipped = new Set(markers.map((m) => m.id));
  assert.deepEqual(Object.keys(ctx.GTA_RETIRED_MARKERS || {}).filter((id) => shipped.has(id)), []);
});
