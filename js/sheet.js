/* ==========================================================================
   MARKER SHEET (phones): the marker panel behaves like a native bottom sheet.
   Drag the top of it up to see everything, down to make it small again or close it.
   A tap on the handle switches between half and full height.
   ========================================================================== */
(function () {
  var panel = document.getElementById('panel'); if (!panel) return;
  var phone = window.matchMedia('(max-width: 820px)');
  var GRAB = 64;                                   // px from the top of the sheet that start a drag
  var start = null;

  function close() { var b = document.getElementById('pClose'); if (b) b.click(); panel.classList.remove('sheet-full'); }
  function settle() { panel.style.transform = ''; panel.style.transition = ''; }

  panel.addEventListener('pointerdown', function (e) {
    if (!phone.matches || e.button > 0) return;
    var top = panel.getBoundingClientRect().top;
    if (e.clientY - top > GRAB || e.target.closest('button, a, input, textarea, select')) return;
    start = { y: e.clientY, t: Date.now(), dy: 0, id: e.pointerId, top: top };
  });
  window.addEventListener('pointermove', function (e) {
    if (!start || e.pointerId !== start.id) return;
    start.dy = e.clientY - start.y;
    if (Math.abs(start.dy) < 6) return;
    if (!start.moving) { start.moving = true; try { panel.setPointerCapture(e.pointerId); } catch (x) {} }
    panel.style.transition = 'none';
    /* down follows the finger; up resists a little (the sheet grows when you let go) */
    panel.style.transform = 'translateY(' + (start.dy > 0 ? start.dy : start.dy / 4) + 'px)';
  });
  function end(e) {
    if (!start || (e && e.pointerId !== start.id)) return;
    var s = start; start = null; settle();
    var fast = Math.abs(s.dy) / Math.max(1, Date.now() - s.t) > 0.5;          // a flick counts too
    var full = panel.classList.contains('sheet-full');
    if (!s.moving) {                                                         // a tap on the handle
      if (s.y - s.top < 22) panel.classList.toggle('sheet-full');
      return;
    }
    if (s.dy < -40 || (fast && s.dy < 0)) panel.classList.add('sheet-full');
    else if (s.dy > 40 || (fast && s.dy > 0)) {
      if (full && s.dy < 220) panel.classList.remove('sheet-full'); else close();
    }
  }
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  /* a closed sheet opens at half height again */
  new MutationObserver(function () { if (panel.hidden) panel.classList.remove('sheet-full'); }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
})();
