(function () {
  const q = new URLSearchParams(location.search), run = (q.get('run') || window.NG_RUNS[0].id).replace(/[^a-z0-9-]/g, '');
  window.NG_BASE = 'runs/' + run + '/';
  window.NG_BOOT = function (m) { const c = q.get('caps'), keep = { records: [], page: ['page'] }[c]; m.full = Object.assign({}, m.caps); m.pretend = keep ? c : null;
    if (keep) for (const k in m.caps) if (!keep.includes(k)) m.caps[k] = false; m.base = window.NG_BASE; window.NG_RUN = m; };
  document.write('<script src="' + window.NG_BASE + 'run.js"><\/script><script src="' + window.NG_BASE + 'recording.js"><\/script>');
})();
