/* Progress merge used by the server backup (scripts/serve.mjs).
   Same rules as App.Store.merge in js/store.js – tests/merge.test.mjs checks that both agree.
   Newest action per item wins: found-at vs unticked-at (removed['f:id']), counters by when they were set. */
export function mergeProgress(a, b) {
  const clean = (x) => { const out = {}; if (x && typeof x === 'object') for (const k of Object.keys(x)) { const v = +x[k]; if (v > 0) out[k] = v; } return out; };
  const norm = (s) => ({ version: 1, found: clean(s && s.found), trophies: clean(s && s.trophies), counters: clean(s && s.counters),
                         removed: clean(s && s.removed), countersAt: clean(s && s.countersAt) });
  a = norm(a); b = norm(b);
  const o = norm({});
  for (const k of [...Object.keys(a.removed), ...Object.keys(b.removed)]) o.removed[k] = Math.max(a.removed[k] || 0, b.removed[k] || 0);
  for (const [key, pre] of [['found', 'f:'], ['trophies', 't:']]) {
    for (const id of [...Object.keys(a[key]), ...Object.keys(b[key])]) {
      const ts = Math.max(a[key][id] || 0, b[key][id] || 0);
      if (ts > (o.removed[pre + id] || 0)) { o[key][id] = ts; delete o.removed[pre + id]; }
    }
  }
  for (const id of [...Object.keys(a.counters), ...Object.keys(b.counters), ...Object.keys(a.countersAt), ...Object.keys(b.countersAt)]) {
    const ta = a.countersAt[id] || 0, tb = b.countersAt[id] || 0;
    const v = ta === tb ? Math.max(a.counters[id] || 0, b.counters[id] || 0) : (ta > tb ? a.counters[id] : b.counters[id]) || 0;
    if (v) o.counters[id] = v;
    if (ta || tb) o.countersAt[id] = Math.max(ta, tb);
  }
  return o;
}
