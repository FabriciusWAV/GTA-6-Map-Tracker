/* ==========================================================================
   MAP SEARCH (sidebar search box, '/' focuses it)
   ========================================================================== */
(function () {
  var U = App.util, D = App.Data, S = App.Store;
  var $ = function (s) { return document.querySelector(s); };
  var sInput = $('#search'), sRes = $('#searchResults');
  /* Search: every word must match (name, place, area, type, your note …). One typo per word is forgiven.
     "flamingo: ocean" limits the search to types whose name contains "flamingo". */
  function sNorm(t) { return String(t || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); }
  function near1(a, b) {                       // edit distance <= 1 (incl. one swap)
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0, j = 0, diff = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++diff > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++;
      else if (a[i + 1] === b[j] && a[i] === b[j + 1]) { i += 2; j += 2; } else { i++; j++; }
    }
    return diff + (a.length - i) + (b.length - j) <= 1;
  }
  function search(raw) {
    var q = sNorm(raw).trim(), typeQ = null, m = q.match(/^([^:]{2,}):\s*(.*)$/);
    if (m) { typeQ = m[1].trim(); q = m[2].trim(); }
    var terms = q ? q.split(/\s+/) : [], nts = App.Notes.all(), out = [];
    if (!terms.length && !typeQ) return out;
    D.items().forEach(function (i) {
      if (!D.shown(i.subcategory)) return;
      var s = D.sub(i.subcategory);
      if (typeQ && sNorm(s.name + ' ' + s.id).indexOf(typeQ) < 0) return;
      var area = App.AreaView ? App.AreaView.areaOf(i) : '', name = sNorm(i.name);
      var hay = sNorm(i.name + ' ' + i.location + ' ' + area + ' ' + i.description + ' ' + s.name + ' ' + i.id + ' ' + (nts[i.id] || ''));
      var score = 0, words = null;
      for (var k = 0; k < terms.length; k++) {
        var t = terms[k];
        if (hay.indexOf(t) >= 0) { if (name.indexOf(t) < 0) score += 2; continue; }
        if (t.length < 4) return;
        words = words || hay.split(/[^a-z0-9]+/);
        if (!words.some(function (w) { return w.length >= 3 && (near1(t, w) || (w.length > t.length && near1(t, w.slice(0, t.length)))); })) return;
        score += 5;
      }
      if (terms.length && name.indexOf(terms[0]) === 0) score -= 1;
      out.push({ i: i, score: score + (S.isFound(i.id) ? 3 : 0), area: area });
    });
    return out.sort(function (a, b) { return a.score - b.score || a.i.name.localeCompare(b.i.name, undefined, { numeric: true }); });
  }
  App.MapSearch = { search: search };
  sInput.addEventListener('input', function () {
    if (!sInput.value.trim()) { sRes.hidden = true; return; }
    var all = search(sInput.value), hits = all.slice(0, 40);
    sRes.hidden = false;
    sRes.innerHTML = hits.length ? hits.map(function (h) {
      var i = h.i, s = D.sub(i.subcategory), f = S.isFound(i.id);
      return '<button data-id="' + U.esc(i.id) + '"' + (f ? ' class="is-found"' : '') + '>' + App.Icons.tile(App.Icons.look(s, i)) + '<span>' + U.esc(i.name) +
        '<small>' + U.esc(s.name) + (h.area ? ' · ' + U.esc(h.area) : '') + (App.Notes.get(i.id) ? ' · note' : '') + '</small></span>' + (f ? '<em title="Found">✓</em>' : '') + '</button>';
    }).join('') + (all.length > hits.length ? '<p class="muted small pad">' + all.length + ' matches – type more to narrow it down</p>' : '')
      : '<p class="muted small pad">No matches · tip: <code>flamingo: ocean</code> searches one type</p>';
  });
  sRes.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-id]'); if (!b) return;
    sRes.hidden = true; App.UI.reveal(b.dataset.id); App.UI.closeSidebar();
  });
  sInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { var b = sRes.querySelector('button[data-id]'); if (b) b.click(); }
    if (e.key === 'Escape') { sInput.value = ''; sRes.hidden = true; }
    if (e.key === 'ArrowDown' && !sRes.hidden) { var f = sRes.querySelector('button[data-id]'); if (f) { e.preventDefault(); f.focus(); } }
  });
  /* ↑ ↓ move through the results, Enter opens one, Esc goes back to the search box */
  sRes.addEventListener('keydown', function (e) {
    var bs = [].slice.call(sRes.querySelectorAll('button[data-id]')), i = bs.indexOf(document.activeElement);
    if (i < 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      var n = i + (e.key === 'ArrowDown' ? 1 : -1);
      if (n < 0) sInput.focus(); else if (bs[n]) bs[n].focus();
    }
    if (e.key === 'Escape') { e.preventDefault(); sInput.focus(); }
  });
})();
