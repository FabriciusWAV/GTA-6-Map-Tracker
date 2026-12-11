/* Two devices on one account: per key, the newer change wins – edits and deletes – and nothing older overwrites it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './harness.mjs';

const j = (o) => JSON.parse(JSON.stringify(o));
const P = 'gta6tracker.progress.v1', N = 'gta6tracker.notes.v1', M = 'gta6tracker.user.v1', S = 'gta6tracker.settings.v1';

test('the newer side wins per key; the other device keeps its own newer keys', () => {
  const { App } = load(['js/util.js']);
  const pc = { data: { [N]: 'pc-notes', [M]: 'markers-old', [P]: 'p-local' }, stamps: { [N]: 200, [M]: 100 } };
  const phone = { data: { [N]: 'phone-notes', [M]: 'markers-new', [P]: 'p-cloud' }, stamps: { [N]: 150, [M]: 300 } };
  const r = App.util.syncMerge(pc, phone, P);
  assert.equal(r.data[N], 'pc-notes');            // PC changed notes last
  assert.equal(r.data[M], 'markers-new');         // phone changed markers last
  assert.equal(r.data[P], 'p-local');             // progress: merged elsewhere, local goes out
  assert.deepEqual(j(r.toLocal), { [M]: 'markers-new' });
  assert.deepEqual(j(r.stamps), { [N]: 200, [M]: 300 });
});

test('a delete on the other device removes the key here; an older delete does not', () => {
  const { App } = load(['js/util.js']);
  const here = { data: { [N]: 'x', [S]: 'y' }, stamps: { [N]: 100, [S]: 500 } };
  const cloud = { data: {}, stamps: { [N]: 200, [S]: 400 } };     // both deleted in the cloud, at 200 and 400
  const r = App.util.syncMerge(here, cloud, P);
  assert.equal(N in r.data, false);
  assert.equal(r.data[S], 'y');
  assert.deepEqual(j(r.toLocal), { [N]: null });
  assert.equal(r.stamps[N], 200);
});

test('old saves without stamps keep this browser; skipped keys and other apps are left out', () => {
  const { App } = load(['js/util.js']);
  const r = App.util.syncMerge({ data: { [N]: 'mine', 'gta6tracker.view.v1': 'v', other: 'o' } }, { data: { [N]: 'theirs', 'gta6tracker.new.v1': 'n' } }, P);
  assert.deepEqual(j(r.data), { [N]: 'mine' });
  assert.deepEqual(j(r.toLocal), {});
  const empty = App.util.syncMerge({ data: { [N]: 'a' }, stamps: { [N]: 5 } }, null, P);
  assert.deepEqual(j(empty.data), { [N]: 'a' });
});
