/* Loads the browser scripts into a Node vm with tiny stubs for window, document and
   localStorage, so the tracker's own logic can be tested without a browser.
     const ctx = load(['js/util.js', 'js/store.js', …]);   ctx.App.Store …  */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

export const ROOT = path.resolve(import.meta.dirname, '..');

export const DATA = ['data/config.js', 'data/areas.js', 'data/markers.js', 'data/ign-markers.js', 'data/ign-migration.js',
  'data/flamingo-snaps.js', 'data/community-markers.js', 'data/guide-markers.js', 'data/missions.js', 'data/checklists.js', 'data/completion.js', 'data/trophies.js'];

export function load(files, opts = {}) {
  const store = new Map(Object.entries(opts.localStorage || {}));
  const el = () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} }, appendChild() {}, remove() {}, addEventListener() {}, setAttribute() {} });
  const ctx = {
    console, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, Date, Math, JSON,
    TextEncoder, URL, Promise, Set, Map, Array, Object, Number, String, Boolean, RegExp, Error, isFinite, parseFloat, parseInt,
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k),
                    key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; } },
    sessionStorage: { getItem: () => null, setItem() {} },
    location: { protocol: 'file:', hash: '', origin: 'file://', pathname: '/index.html' },
    navigator: {},
    addEventListener() {}, removeEventListener() {},
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: el, addEventListener() {}, body: el() }
  };
  ctx.window = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  ctx.__storage = store;
  return ctx;
}
