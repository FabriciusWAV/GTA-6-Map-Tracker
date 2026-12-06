/* ==========================================================================
   GANG OPERATION VALUABLES – IGN's description of an illegal operation
     "Security: High\n\nKey Valuables:\n- Safe\n- Kingfishers Akulus Revolver"
   becomes a short list. Each "Safe" line takes the next of IGN's named safes
   at that place (item.safes: "Office Safe", "Dock Warehouse Safe" …) and its
   code from window.GTA_SAFE_CODES when a guide lists one.
   ========================================================================== */
App.Valuables = (function () {
  var FIX = [[/\bWesetern\b/g, 'Western'], [/\bOctaine\b/g, 'Octane']];

  /* → { text: what is left of the description, security: 'High' | '', lines: ['Safe', …] } */
  function split(desc) {
    var d = String(desc || ''), out = { text: d.trim(), security: '', lines: [] };
    var m = /(?:^|\n)\s*Key Valuables\s*:\s*\n((?:[ \t]*[-•][^\n]*(?:\n|$))+)/i.exec(d);
    if (!m) return out;
    out.lines = m[1].split('\n').map(function (l) { return l.replace(/^\s*[-•]\s*/, '').trim(); }).filter(Boolean);
    var rest = d.slice(0, m.index) + '\n' + d.slice(m.index + m[0].length);
    var s = /(?:^|\n)\s*Security\s*:\s*([^\n]+)/i.exec(rest);
    if (s) { out.security = s[1].trim(); rest = rest.slice(0, s.index) + '\n' + rest.slice(s.index + s[0].length); }
    out.text = rest.replace(/\n{2,}/g, '\n').trim();
    return out;
  }

  function kind(name) {
    if (/^safe$/i.test(name)) return 'safe';
    if (/\bVehicle$/i.test(name) || /\bSchafter$/i.test(name)) return 'vehicle';
    if (/\bWatch$/i.test(name)) return 'watch';
    if (/\b(Revolver|Shotgun|SMG|Rifle|Pistol|Sniper)$/i.test(name)) return 'weapon';
    return 'other';
  }

  /* → [{ k: safe|weapon|vehicle|watch|other, name, code?, by?, clue? }] – safes first, then the rest as IGN lists them */
  function list(item, codes) {
    var sp = split(item && item.description), named = ((item && item.safes) || []).slice(), rows = [];
    codes = codes || (typeof window !== 'undefined' && window.GTA_SAFE_CODES) || {};
    function safeRow(s) {
      var c = s && codes[s.id], r = { k: 'safe', name: s ? s.name : 'Safe' };
      if (c && c.code) { r.code = String(c.code); r.by = String(c.by || '').length; if (c.clue) r.clue = c.clue; }
      else if (c && c.open) r.open = c.open;            // 'break': guides agree there is no code
      return r;
    }
    sp.lines.forEach(function (l) {
      FIX.forEach(function (f) { l = l.replace(f[0], f[1]); });
      var k = kind(l);
      if (k === 'safe') rows.push(safeRow(named.shift()));
      else rows.push({ k: k, name: k === 'vehicle' ? l.replace(/\s+Vehicle$/i, '') : l });
    });
    named.forEach(function (s) { rows.push(safeRow(s)); });       // a safe IGN mapped but didn't list
    var ORDER = ['safe', 'weapon', 'vehicle', 'watch', 'other'];
    rows.forEach(function (r, i) { r._i = i; });
    rows.sort(function (a, b) { return (ORDER.indexOf(a.k) - ORDER.indexOf(b.k)) || (a._i - b._i); });
    rows.forEach(function (r) { delete r._i; });
    return { security: sp.security, rows: rows, text: sp.text };
  }

  var NAMES = { safe: 'Safe', weapon: 'Weapon', vehicle: 'Vehicle', watch: 'Watch', other: 'Item' };
  return { split: split, list: list, kind: kind, NAMES: NAMES };
})();
