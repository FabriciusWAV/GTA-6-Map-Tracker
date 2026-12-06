/* Error messages: a full browser storage and a broken file give a reason, not browser jargon. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './harness.mjs';

const ctx = load(['js/util.js']);
const U = ctx.App.util;

test('storage full is recognised in every browser', () => {
  for (const e of [{ name: 'QuotaExceededError' }, { name: 'NS_ERROR_DOM_QUOTA_REACHED' }, { code: 22 }, { code: 1014 }]) assert.ok(U.isQuota(e), JSON.stringify(e));
  assert.ok(!U.isQuota(new Error('other')));
  assert.match(U.storageError({ name: 'QuotaExceededError' }), /storage is full/);
  assert.match(U.storageError(new Error('x')), /would not save/);
});

test('a full storage warns once, then stays quiet for a while', () => {
  const shown = [];
  U.toast = (m) => shown.push(m);
  ctx.localStorage.setItem = () => { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; };
  assert.equal(U.lsSet('k', 1), false);
  assert.equal(U.lsSet('k', 2), false);
  assert.equal(shown.length, 1);
});

test('a broken file says so', () => {
  assert.equal(U.fileError(new SyntaxError('Unexpected token <')), 'This is not a valid JSON file.');
  assert.equal(U.fileError(new Error('Not a progress backup file')), 'Not a progress backup file');
});
