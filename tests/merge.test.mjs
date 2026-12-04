import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './harness.mjs';
import { mergeProgress } from '../scripts/merge.mjs';

const { App } = load(['js/util.js', 'js/store.js']);
const merge = (a, b) => JSON.parse(JSON.stringify(App.Store.merge(a, b)));   // plain objects across the vm boundary

const CASES = {
  'found on one side only is kept': [{ found: { a: 100 } }, { found: {} }],
  'unticked later wins over found earlier': [{ found: { a: 100 } }, { removed: { 'f:a': 200 } }],
  'found again after untick wins': [{ found: { a: 300 } }, { removed: { 'f:a': 200 } }],
  'newest found timestamp is kept': [{ found: { a: 100 } }, { found: { a: 150 } }],
  'counter: newest setting wins even when lower': [{ counters: { c: 9 }, countersAt: { c: 10 } }, { counters: { c: 4 }, countersAt: { c: 20 } }],
  'counter: same time -> highest': [{ counters: { c: 9 }, countersAt: { c: 10 } }, { counters: { c: 4 }, countersAt: { c: 10 } }],
  'counter reset to 0 later wins': [{ counters: { c: 9 }, countersAt: { c: 10 } }, { countersAt: { c: 20 } }],
  'trophies follow the same rules': [{ trophies: { t: 50 } }, { removed: { 't:t': 60 }, trophies: {} }],
  'junk values are dropped': [{ found: { a: 'x', b: -1, c: 5 } }, null]
};

for (const [name, [a, b]] of Object.entries(CASES)) {
  test('merge: ' + name, () => {
    const client = merge(a, b);
    assert.deepEqual(client, mergeProgress(a, b), 'browser and server merge must agree');
    assert.deepEqual(merge(b, a), client, 'merge must not depend on the order');
  });
}

test('merge: expected results', () => {
  assert.deepEqual(merge(...CASES['unticked later wins over found earlier']).found, {});
  assert.deepEqual(merge(...CASES['found again after untick wins']).found, { a: 300 });
  assert.equal(merge(...CASES['counter: newest setting wins even when lower']).counters.c, 4);
  assert.equal(merge(...CASES['counter: same time -> highest']).counters.c, 9);
  assert.equal(merge(...CASES['counter reset to 0 later wins']).counters.c, undefined);
  assert.deepEqual(merge(...CASES['junk values are dropped']).found, { c: 5 });
});

test('store: setFoundMany emits one event and skips unchanged ids', () => {
  const { App: A } = load(['js/util.js', 'js/store.js']);
  const events = [];
  A.Store.subscribe((e) => events.push(e));
  A.Store.setFound('a', true);
  const changed = A.Store.setFoundMany(['a', 'b', 'c'], true);
  assert.deepEqual([...changed], ['b', 'c']);
  assert.equal(events.length, 2);
  assert.equal(events[1].type, 'foundMany');
  assert.ok(A.Store.isFound('c'));
});
