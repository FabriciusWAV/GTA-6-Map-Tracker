import test from 'node:test';
import assert from 'node:assert/strict';
import { load, DATA } from './harness.mjs';

const { App, GTA_COMPLETION } = load([...DATA, 'js/util.js', 'js/store.js', 'js/data.js']);
const D = App.Data, S = App.Store;

test('100%: the requirement weights add up to 100', () => {
  const sum = GTA_COMPLETION.groups.reduce((a, g) => a + g.items.reduce((b, r) => b + r.weight, 0), 0);
  assert.ok(Math.abs(sum - 100) < 1e-9, 'weights sum to ' + sum);
});

test('100%: nothing done is 0%', () => {
  assert.equal(D.completionScore().pct, 0);
});

test('100%: every requirement met is 100% and unlocks the completion trophy', () => {
  const before = D.completionScore().pct;
  D.completion().groups.forEach((g) => g.items.forEach((r) => S.setCount(r.id, r.unit === 'percent' ? 100 : r.target)));
  const sc = D.completionScore();
  assert.ok(sc.pct > before);
  assert.ok(Math.abs(sc.pct - 100) < 1e-6, 'got ' + sc.pct);
  assert.equal(sc.done, sc.total);
  const t = D.trophies().find((x) => (x.requirement || {}).type === 'completion');
  if (t) assert.ok(D.trophyProgress(t).done);
});

test('100%: a counter can never count more than its target', () => {
  const r = D.completion().groups[0].items.find((x) => x.unit !== 'percent');
  S.setCount(r.id, r.target * 10);
  const p = D.reqProgress(r);
  assert.ok(p.frac <= 1);
});

test('100%: finding map markers raises the matching requirement', () => {
  const ctx = load([...DATA, 'js/util.js', 'js/store.js', 'js/data.js']);
  const d = ctx.App.Data, s = ctx.App.Store;
  const r = d.completion().groups.flatMap((g) => g.items).find((x) => x.sub && x.unit !== 'percent' && d.subProgress(x.sub).mapped >= 3);
  const ids = d.items().filter((i) => i.subcategory === r.sub).slice(0, 3).map((i) => i.id);
  const before = d.reqProgress(r).cur;
  s.setFoundMany(ids, true);
  assert.equal(d.reqProgress(r).cur, before + 3);
});
