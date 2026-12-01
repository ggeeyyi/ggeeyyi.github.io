(function () {
  var root = document.body.getAttribute('data-root'), q = document.getElementById('q'), hits = document.getElementById('hits'), index = null;
  var menu = document.querySelector('.menu');
  function fit() { if (window.matchMedia('(min-width: 901px)').matches) menu.open = true; }
  fit(); window.addEventListener('resize', fit);
  var cur = document.querySelector('.side a[aria-current]');
  if (cur && menu.open && cur.scrollIntoView) cur.scrollIntoView({ block: 'center' });
  function load(cb) {
    if (index) return cb();
    fetch(root + '/search.json').then(function (r) { return r.json(); }).then(function (d) { index = d; cb(); }).catch(function () { index = []; cb(); });
  }
  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function run() {
    var words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) { hits.hidden = true; return; }
    var scored = [];
    index.forEach(function (p) {
      var t = p.t.toLowerCase(), x = p.x.toLowerCase(), s = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i], a = t.indexOf(w), b = x.indexOf(w);
        if (a < 0 && b < 0) return;
        s += (a >= 0 ? 10 : 0) + (b >= 0 ? 1 : 0);
      }
      var at = x.indexOf(words[0]), snip = at < 0 ? '' : p.x.slice(Math.max(0, at - 40), at + 90);
      scored.push({ p: p, s: s, snip: snip });
    });
    scored.sort(function (a, b) { return b.s - a.s || a.p.t.localeCompare(b.p.t); });
    hits.innerHTML = scored.length ? scored.slice(0, 12).map(function (h) {
      return '<li><a href="' + root + '/' + h.p.u + '">' + esc(h.p.t) + '<small>' + esc(h.p.k) + (h.snip ? ' · …' + esc(h.snip) + '…' : '') + '</small></a></li>';
    }).join('') : '<li class="none">No page matches.</li>';
    hits.hidden = false;
  }
  q.addEventListener('focus', function () { load(run); });
  q.addEventListener('input', function () { load(run); });
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { q.value = ''; hits.hidden = true; }
    if (e.key === 'Enter') { var a = hits.querySelector('a'); if (a) location.href = a.href; }
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.search')) hits.hidden = true; });
})();
