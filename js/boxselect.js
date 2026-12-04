/* ==========================================================================
   SHIFT + DRAG on the map: mark every visible marker in the box found / not found
   (js/map.js draws the box and calls App.BoxSelect with its world bounds)
   ========================================================================== */
(function () {
  var U = App.util, D = App.Data, S = App.Store;
  var $ = function (s) { return document.querySelector(s); };
  var boxPop = null;
  function closeBoxPop() { if (boxPop) { boxPop.remove(); boxPop = null; } }
  function boxSelect(b, pt) {
    closeBoxPop();
    var list = App.UI.visible().filter(function (i) {
      return D.tracked(i.subcategory) && i.world.x >= b.minX && i.world.x <= b.maxX && i.world.y >= b.minY && i.world.y <= b.maxY;
    });
    if (!list.length) { U.toast('No tracked markers in that box'); return; }
    var nFound = list.filter(function (i) { return S.isFound(i.id); }).length, ids = list.map(function (i) { return i.id; });
    var types = {}; list.forEach(function (i) { var n = D.sub(i.subcategory).name; types[n] = (types[n] || 0) + 1; });
    boxPop = document.createElement('div');
    boxPop.className = 'box-pop';
    boxPop.innerHTML = '<b>' + list.length + ' marker' + (list.length === 1 ? '' : 's') + ' in the box</b>' +
      '<small>' + Object.keys(types).sort(function (a, c) { return types[c] - types[a]; }).slice(0, 4).map(function (n) { return types[n] + '× ' + U.esc(n); }).join(' · ') +
        (Object.keys(types).length > 4 ? ' …' : '') + '<br>' + nFound + ' found · ' + (list.length - nFound) + ' not found</small>' +
      '<div class="box-btns">' + (nFound < list.length ? '<button data-box="1" class="primary">Mark all found</button>' : '') +
        (nFound ? '<button data-box="0">Mark all not found</button>' : '') + '<button data-box="x">Cancel</button></div>';
    var wrap = $('.map-wrap'); wrap.appendChild(boxPop);
    var r = wrap.getBoundingClientRect();
    boxPop.style.left = Math.max(8, Math.min(pt.x - r.left, r.width - boxPop.offsetWidth - 8)) + 'px';
    boxPop.style.top = Math.max(8, Math.min(pt.y - r.top + 10, r.height - boxPop.offsetHeight - 8)) + 'px';
    boxPop.onclick = function (e) {
      var bt = e.target.closest('[data-box]'); if (!bt) return;
      closeBoxPop(); if (bt.dataset.box === 'x') return;
      var v = bt.dataset.box === '1', changed = S.setFoundMany(ids, v);
      U.toast(changed.length + ' marked ' + (v ? 'found' : 'not found'), { label: 'Undo', fn: function () { App.UI.undo(); } }, 7000);
    };
    var b0 = boxPop.querySelector('button'); if (b0) b0.focus();
  }
  document.addEventListener('keydown', function (e) { if (boxPop && e.key === 'Escape') { e.stopPropagation(); closeBoxPop(); } }, true);
  document.addEventListener('mousedown', function (e) { if (boxPop && !boxPop.contains(e.target)) closeBoxPop(); });
  App.BoxSelect = boxSelect;
})();
