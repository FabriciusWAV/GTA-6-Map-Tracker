import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './harness.mjs';

const PROG = 'gta6tracker.progress.v1';

function fresh() {
  const ctx = load(['js/util.js', 'js/profiles.js'], { localStorage: { [PROG]: '{"found":{"a":1}}' } });
  ctx.reloads = 0;
  ctx.location.reload = () => { ctx.reloads++; };
  return ctx;
}

test('starts with a single Main profile and no query string', () => {
  const { App } = fresh();
  assert.equal(App.Profiles.active(), 'main');
  assert.equal(App.Profiles.many(), false);
  assert.equal(App.Profiles.qs(), '');
});

test('ids are slugs, unique and never "main"', () => {
  const { App } = fresh();
  assert.equal(App.Profiles.create('Second Run!').id, 'second-run');
  assert.equal(App.Profiles.create('Second run').id, 'second-run-2');
  assert.equal(App.Profiles.create('Main').id, 'main-2');
  assert.equal(App.Profiles.create('   '), null);
});

test('switching stashes progress and brings it back', () => {
  const ctx = fresh(), P = ctx.App.Profiles, ls = ctx.localStorage;
  const p = P.create('Test');
  P.switchTo(p.id);
  assert.equal(P.active(), p.id);
  assert.equal(P.qs(), '?profile=' + p.id);
  assert.equal(ls.getItem(PROG), null, 'the new profile starts empty');
  assert.equal(ls.getItem('gta6tracker.p.main.progress.v1'), '{"found":{"a":1}}');
  ls.setItem(PROG, '{"found":{"b":2}}');
  P.switchTo('main');
  assert.equal(ls.getItem(PROG), '{"found":{"a":1}}');
  assert.equal(ls.getItem('gta6tracker.p.test.progress.v1'), '{"found":{"b":2}}');
  assert.equal(ctx.reloads, 2);
});

test('the active profile cannot be deleted; others take their data with them', () => {
  const ctx = fresh(), P = ctx.App.Profiles, ls = ctx.localStorage;
  const p = P.create('Other');
  assert.equal(P.remove('main'), false);
  P.switchTo(p.id); P.switchTo('main');
  assert.equal(P.remove(p.id), true);
  assert.equal(ls.getItem('gta6tracker.p.other.progress.v1'), null);
  assert.equal(P.many(), false);
});
