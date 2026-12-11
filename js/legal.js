/* privacy.html / terms.html: fill in owner, contact and date from GTA_CONFIG.legal (data/config.js) */
(function () {
  var L = (window.GTA_CONFIG || {}).legal || {};
  document.querySelectorAll('[data-legal]').forEach(function (el) {
    var k = el.dataset.legal, v = L[k];
    if (k === 'contact' && v) { el.innerHTML = ''; var a = document.createElement('a'); a.href = 'mailto:' + v; a.textContent = v; el.appendChild(a); return; }
    if (v) { el.textContent = v; return; }
    el.textContent = k === 'owner' ? 'the site owner' : k === 'contact' ? '(contact e-mail coming soon)' : '';
    el.classList.add('missing');
  });
})();
