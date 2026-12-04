/* ==========================================================================
   KEYBOARD SHORTCUTS  –  press ? (or the ? button in the top bar)
   ========================================================================== */
(function () {
  var GROUPS = [
    ['Map', [
      ['/', 'Search markers'],
      ['F', 'Mark the selected marker found / not found'],
      ['H', 'Hide found markers (To do) / show all'],
      ['N', 'Needed: only what still counts for 100% and the Platinum'],
      ['Esc', 'Close the marker panel'],
      ['?', 'This list']
    ]],
    ['Quick map mode', [
      ['Q', 'Turn quick map mode on / off'],
      ['1 – 9', 'Pick the type to place'],
      ['Ctrl + Z', 'Undo the last placed marker'],
      ['Esc', 'Leave quick map mode']
    ]],
    ['Screenshots', [
      ['← →', 'Previous / next picture'],
      ['Esc', 'Close the picture']
    ]]
  ];
  var dlg = document.createElement('dialog');
  dlg.className = 'editor keys-dlg'; dlg.id = 'keysDialog';
  dlg.innerHTML = '<div class="keys-in"><h2>Keyboard shortcuts</h2>' + GROUPS.map(function (g) {
    return '<h3>' + g[0] + '</h3><dl>' + g[1].map(function (k) {
      return '<dt>' + k[0].split(' ').map(function (p) { return /^[+–]$/.test(p) ? p : '<kbd>' + p + '</kbd>'; }).join(' ') + '</dt><dd>' + k[1] + '</dd>';
    }).join('') + '</dl>';
  }).join('') + '<p class="muted small">Shortcuts work on the Map tab, not while you type in a field.</p>' +
    '<div class="keys-btns"><button class="ob-btn" data-close>Close</button></div></div>';
  document.body.appendChild(dlg);
  dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });

  var btn = document.createElement('button');
  btn.className = 'keys-btn'; btn.title = 'Keyboard shortcuts (?)'; btn.setAttribute('aria-label', 'Keyboard shortcuts');
  btn.textContent = '?';
  btn.onclick = function () { dlg.showModal(); };
  document.querySelector('header.top').appendChild(btn);

  document.addEventListener('keydown', function (e) {
    if (e.key !== '?' || e.target.matches('input, textarea, select') || document.querySelector('dialog[open]')) return;
    e.preventDefault(); dlg.showModal();
  });
})();
