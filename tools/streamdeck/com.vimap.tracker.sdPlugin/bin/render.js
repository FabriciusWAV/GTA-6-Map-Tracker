/* ==========================================================================
   KEY IMAGES – 144×144 SVG drawn from the tracker's live summary
   (GET /api/progress/stream). Pure functions: tests/streamdeck.test.mjs.
   ========================================================================== */
'use strict';

const BG = '#16181d', TEXT = '#f2f3f5', MUTED = '#8b919c', GREEN = '#4cc38a', ACCENT = '#e0648f';
const FONT = "font-family=\"Segoe UI, Arial, sans-serif\"";

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function clip(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; }

/* the tracker's glyph markup (<svg viewBox="0 0 24 24" fill="currentColor">…</svg>) placed at x,y */
function glyph(markup, x, y, size, color) {
  if (!markup) return '';
  const inner = String(markup).replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/currentColor/g, color);
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + (size / 24) + ')" fill="' + color + '">' + inner + '</g>';
}
/* thin line icon (stroke) */
function line(d, x, y, size, color) {
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + (size / 24) + ')" fill="none" stroke="' + color +
    '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + d + '</g>';
}
function key(body, dim) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 144 144">' +
    '<rect width="144" height="144" fill="' + BG + '"/>' + (dim ? '<g opacity=".38">' + body + '</g>' : body) + '</svg>';
}
function bar(cur, max, y) {
  const f = max ? Math.max(0, Math.min(1, cur / max)) : 0, w = 108;
  return '<rect x="18" y="' + y + '" width="' + w + '" height="5" rx="2.5" fill="#2a2e36"/>' +
    (f ? '<rect x="18" y="' + y + '" width="' + Math.max(5, Math.round(w * f)) + '" height="5" rx="2.5" fill="' + (f >= 1 ? GREEN : ACCENT) + '"/>' : '');
}
function tile(color, fg, markup, x, y, s) {
  return '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" rx="' + Math.round(s * .24) + '" fill="' + (color || '#3a4150') + '"/>' +
    glyph(markup, x + s * .18, y + s * .18, s * .64, fg || '#fff');
}
function label(t, y, size, color, weight) {
  return '<text x="72" y="' + y + '" text-anchor="middle" ' + FONT + ' font-size="' + size + '" font-weight="' + (weight || 600) + '" fill="' + (color || TEXT) + '">' + esc(t) + '</text>';
}
function dataUri(svg) { return 'data:image/svg+xml;base64,' + Buffer.from(svg, 'utf8').toString('base64'); }

/* ---------- Type counter: icon, name, 7 / 12, bar ---------- */
function typeKey(cat, offline) {
  if (!cat) return key(label('Pick a type', 78, 15, MUTED, 500), offline);
  const done = cat.max && cat.cur >= cat.max;
  return key(
    tile(cat.color, cat.fg, cat.glyph || cat.svg, 50, 12, 44) +
    label(clip(cat.name, 15), 78, 14, MUTED, 500) +
    label(cat.cur + ' / ' + cat.max, 110, 26, done ? GREEN : TEXT, 700) +
    bar(cat.cur, cat.max, 124), offline);
}

/* ---------- Action keys ---------- */
const ACTIONS = {
  found:          { label: 'Found',       d: '<path d="m5 12.5 4.2 4.2L19 7"/>' },
  foundnext:      { label: 'Found + next', d: '<path d="m3.5 12 3.6 3.6 6.4-7.1"/><path d="M14.5 15.5h6m-2.4-2.4 2.4 2.4-2.4 2.4"/>' },
  next:           { label: 'Next',        d: '<circle cx="12" cy="12" r="8.5"/><path d="M10.2 8.4 13.8 12l-3.6 3.6"/>' },
  undo:           { label: 'Undo',        d: '<path d="M9 7 4.5 11.5 9 16"/><path d="M5 11.5h9.5a5 5 0 0 1 0 10H11"/>' },
  route:          { label: 'Route',       d: '<circle cx="6" cy="19" r="2.2"/><circle cx="18" cy="5" r="2.2"/><path d="M8.2 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.8"/>' },
  hide:           { label: 'Hide found',  d: '<path d="M3 12s3.3-6 9-6 9 6 9 6-3.3 6-9 6-9-6-9-6Z"/><circle cx="12" cy="12" r="2.6"/><path d="M4 20 20 4"/>' },
  areas:          { label: 'Areas %',     d: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>' },
  'page-map':       { label: 'Map',        d: '<path d="m3 6 6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5Z"/><path d="M9 3.5v14.5M15 6v14.5"/>' },
  'page-dashboard': { label: 'Dashboard',  d: '<rect x="3.5" y="3.5" width="7" height="9" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="5" rx="1.5"/><rect x="13.5" y="11.5" width="7" height="9" rx="1.5"/><rect x="3.5" y="15.5" width="7" height="5" rx="1.5"/>' },
  'page-checklist': { label: 'Checklist',  d: '<path d="m4 6.5 1.6 1.6L8.5 5M4 12.5l1.6 1.6 2.9-3.1M4 18.5l1.6 1.6 2.9-3.1"/><path d="M12 7h8M12 13h8M12 19h8"/>' },
  'page-platinum':  { label: 'Platinum',   d: '<path d="M7 4h10v4a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20.5h7"/>' },
  'page-missing':   { label: 'Missing',    d: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>' },
  'page-overlay':   { label: 'OBS overlay', d: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>' },
  'page-play':      { label: 'Play view',  d: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>' }
};

/* found / found + next / next / route also show the current task (icon + count) */
function actionKey(action, live, offline) {
  const a = ACTIONS[action] || ACTIONS.found, f = live && live.focus, withTask = /^(found|foundnext|next|route)$/.test(action);
  if (withTask && f) {
    const ic = f.icon || {}, cat = live.focusRef && (live.cats || []).find((c) => c.id === live.focusRef.id);
    return key(
      tile(ic.color, ic.fg, (cat && cat.glyph) || ic.svg, 14, 14, 40) +
      line(a.d, 88, 16, 38, TEXT) +
      label(clip(f.title, 15), 78, 14, MUTED, 500) +
      label((f.curText || f.cur) + ' / ' + (f.maxText || f.max), 106, 22, f.cur >= f.max ? GREEN : TEXT, 700) +
      label(a.label, 132, 13, MUTED, 500), offline);
  }
  return key(line(a.d, 44, 22, 56, TEXT) + label(a.label, 112, 17, TEXT, 600) +
    (withTask && live && !f ? label('no current task', 132, 11, MUTED, 500) : ''), offline);
}

/* ---------- Completion: 100% ring + trophies ---------- */
function overallKey(live, offline) {
  if (!live) return key(label('Open the', 64, 15, MUTED, 500) + label('tracker', 84, 15, MUTED, 500), true);
  const p = Math.max(0, Math.min(100, +live.pct || 0)), r = 40, C = 2 * Math.PI * r, t = live.trophies || {};
  return key(
    '<circle cx="72" cy="58" r="' + r + '" fill="none" stroke="#2a2e36" stroke-width="9"/>' +
    '<circle cx="72" cy="58" r="' + r + '" fill="none" stroke="' + (p >= 100 ? GREEN : ACCENT) + '" stroke-width="9" stroke-linecap="round" ' +
      'stroke-dasharray="' + (C * p / 100).toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 72 58)"/>' +
    label(Math.round(p) + '%', 67, 26, TEXT, 700) +
    label((t.done || 0) + ' / ' + (t.total || 0) + ' trophies', 126, 14, t.platinum ? GREEN : MUTED, 500), offline);
}

module.exports = { typeKey, actionKey, overallKey, dataUri, ACTIONS, esc, clip };
