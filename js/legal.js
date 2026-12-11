/* privacy.html / terms.html / about.html: owner, contact and date from GTA_CONFIG.legal (data/config.js).
   No owner or e-mail set: "the developer of VI Map Tracker", and contact goes through GitHub Issues. */
(function () {
  var L = (window.GTA_CONFIG || {}).legal || {}, ISSUES = 'https://github.com/FabriciusWAV/GTA-6-Map-Tracker/issues';
  function link(href, text) { var a = document.createElement('a'); a.href = href; a.textContent = text; if (href.indexOf('http') === 0) { a.target = '_blank'; a.rel = 'noopener'; } return a; }
  document.querySelectorAll('[data-legal]').forEach(function (el) {
    var k = el.dataset.legal, v = L[k];
    if (k === 'contact') { el.textContent = ''; el.appendChild(v ? link('mailto:' + v, v) : link(ISSUES, 'GitHub Issues')); return; }
    el.textContent = v || (k === 'owner' ? 'the developer of VI Map Tracker' : '');
  });
})();
