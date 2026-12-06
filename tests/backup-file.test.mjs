/* The backup file holds everything a browser knows (10.4): export → wipe → import gives the same browser back. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from './harness.mjs';

const BROWSER = {
  'gta6tracker.progress.v1': JSON.stringify({ version: 1, found: { 'ign-1': 1 }, trophies: { t1: 1 }, counters: { c: 3 } }),
  'gta6tracker.notes.v1': JSON.stringify({ 'ign-1': 'under the bridge' }),
  'gta6tracker.userMarkers.v1': JSON.stringify([{ id: 'u1', name: 'Mine' }]),
  'gta6tracker.profiles.v1': JSON.stringify({ active: 'main', list: [{ id: 'main', name: 'Main' }, { id: 'nr2', name: 'Run 2' }] }),
  'gta6tracker.p.nr2.progress.v1': JSON.stringify({ version: 1, found: { 'ign-2': 1 } }),
  'gta6tracker.psn.v1': '{"cache":true}',           // cache: not in the file
  'other.site.key': 'x'                              // not ours: never touched
};

test('export, wipe, import: every tracker key comes back, caches and other keys are left alone', () => {
  const a = load(['js/util.js'], { localStorage: BROWSER });
  a.GTA_APP_VERSION = '1.0.0';
  const file = JSON.parse(JSON.stringify(a.App.util.backupDump(a.localStorage)));
  assert.equal(file.kind, 'vi-map-backup');
  assert.equal(file.app, '1.0.0');
  assert.ok(!('gta6tracker.psn.v1' in file.data) && !('other.site.key' in file.data));
  assert.equal(Object.keys(file.data).length, 5);

  /* a fresh browser with some leftovers of its own */
  const b = load(['js/util.js'], { localStorage: { 'gta6tracker.notes.v1': '{"old":"note"}', 'gta6tracker.goal.v1': '"x"', 'gta6tracker.psn.v1': '{}', 'other.site.key': 'y' } });
  assert.ok(b.App.util.isFullBackup(file));
  assert.equal(b.App.util.backupLoad(b.localStorage, file), 5);
  for (const k of Object.keys(file.data)) assert.equal(b.localStorage.getItem(k), BROWSER[k], k);
  assert.equal(b.localStorage.getItem('gta6tracker.goal.v1'), null, 'keys not in the backup are cleared');
  assert.equal(b.localStorage.getItem('gta6tracker.psn.v1'), '{}', 'caches stay');
  assert.equal(b.localStorage.getItem('other.site.key'), 'y');
});

test('an old progress-only file is not taken for a full backup', () => {
  const U = load(['js/util.js']).App.util;
  assert.ok(!U.isFullBackup({ version: 1, found: {} }));
  assert.ok(!U.isFullBackup(null));
});
