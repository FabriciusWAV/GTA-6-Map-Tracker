import test from 'node:test';
import assert from 'node:assert/strict';
import { load, DATA } from './harness.mjs';

const { App } = load([...DATA, 'js/util.js', 'js/store.js', 'js/data.js']);
const D = App.Data;

test('each type says what "done" means', () => {
  assert.equal(D.verb('drone-trials').done, 'Completed');
  assert.equal(D.verb('races').not, 'Not completed');
  assert.equal(D.verb('vaults').done, 'Robbed');
  assert.equal(D.verb('collectible-cards').mark, 'Mark as Collected');
  assert.equal(D.verb('cocaine-flamingos').done, 'Found');
  assert.equal(D.verb('no-such-type').done, 'Found');
});

test('every verb entry names a type that exists', () => {
  const ids = ['story-missions', 'optional-missions', 'stranger-missions', 'illegal-operations', 'races', 'race-challenges', 'drone-trials',
    'shooting-ranges', 'golf-courses', 'pool-tables', 'basketball-hoops', 'arcades', 'meditation-spots', 'stunts', 'bank-jobs', 'payday-loans',
    'smash-n-grabs', 'vaults', 'stick-ups', 'fences', 'garages', 'collectible-cards', 'magazines', 'unique-playlists'];
  ids.forEach((id) => assert.ok(D.sub(id), id + ' is a type'));
});
