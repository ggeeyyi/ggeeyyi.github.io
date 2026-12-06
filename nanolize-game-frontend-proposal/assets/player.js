/* The replay bar of the dry run. The pages are the real pages; the player only moves the time they are folded at.
   URL: ?t=SECONDS opens a moment and stays; ?c=N opens chapter N; ?embed=1 hides the bar (a parent page drives the
   time with postMessage({ng_t: seconds})); otherwise it plays on load. */
(function () {
  'use strict';
  const NG = window.NG, end = NG.rec.run.end, q = new URLSearchParams(location.search), embed = q.get('embed') === '1';
  const SPEED = 1500;                                  // seconds of the run for one second of replay, at 1x
  let t = 0, playing = false, speed = 1, last = 0, raf = 0; const subs = [];
  /* ?at=r5 opens the middle of a milestone (the same word for any run); ?at=end the delivered run */
  const atOf = id => { if (id === 'end') return end; const sp = NG.fold(end).msSpan[id]; return sp ? Math.round(sp.t0 + ((sp.t1 || end) - sp.t0) * .62) : 0; };
  const start = q.has('t') ? +q.get('t') : q.has('at') ? atOf(q.get('at')) : q.has('c') ? NG.CHAPTERS[+q.get('c')].t : null;
  const bar = document.createElement('div'); bar.className = 'ng-replay'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Replayed dry run');
  bar.innerHTML = '<div class="ng-replay-row"><b class="ng-replay-title">Dry run</b>'
    + '<select id="rp-ch" aria-label="Moment">' + NG.CHAPTERS.map((c, i) => '<option value="' + i + '">' + c.label + '</option>').join('') + '</select>'
    + '<button type="button" id="rp-prev" title="Previous moment" aria-label="Previous moment">‹</button>'
    + '<button type="button" class="ng-replay-play" id="rp-play">Play</button>'
    + '<button type="button" id="rp-next" title="Next moment" aria-label="Next moment">›</button>'
    + '<input type="range" id="rp-range" min="0" max="' + end + '" step="60" value="0" aria-label="Time in the run">'
    + '<span class="ng-replay-frame" id="rp-time"></span>'
    + '<label class="ng-replay-l" for="rp-speed">Speed</label><select id="rp-speed"><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option><option value="4">4×</option></select></div>'
    + '<p class="ng-replay-note">A scripted run of an original game, with illustrative data: no nanogame run produced it. <label>Run <select id="rp-run">' + (window.NG_RUNS || []).map(r => '<option value="' + r.id + '"' + (r.id === NG_RUN.id ? ' selected' : '') + '>' + r.title + '</option>').join('') + '</select></label> <label>The run gives <select id="rp-caps"><option value="full">everything it has</option><option value="page"' + (NG_RUN.pretend === 'page' ? ' selected' : '') + '>its page only</option><option value="records"' + (NG_RUN.pretend === 'records' ? ' selected' : '') + '>records only</option></select></label></p>';
  if (!embed) { document.body.prepend(bar); document.body.classList.add('has-replay'); }
  const $ = id => bar.querySelector('#' + id);
  function chapterAt(x) { let k = 0; NG.CHAPTERS.forEach((c, i) => { if (c.t <= x + 1) k = i; }); return k; }
  function show() {
    if (!embed) { $('rp-range').value = t; $('rp-time').textContent = NG.clock(t) + ' · ' + NG.dur(t) + ' in'; $('rp-ch').value = chapterAt(t); $('rp-play').textContent = playing ? 'Pause' : t >= end ? 'Again' : 'Play'; }
    const v = NG.fold(t); subs.forEach(f => f(v));
  }
  function set(x, keep) { t = Math.max(0, Math.min(end, x)); if (!keep) stop(); show(); }
  function tick(now) {
    if (!playing) return; const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const v = NG.fold(t); const fast = v.blocked ? 6 : 1;                    // a wait for the owner is not watched in full
    t += dt * SPEED * speed * fast; if (t >= end) { t = end; playing = false; } show(); if (playing) raf = requestAnimationFrame(tick);
  }
  function play() { if (t >= end) t = 0; playing = true; last = performance.now(); raf = requestAnimationFrame(tick); show(); }
  function stop() { playing = false; cancelAnimationFrame(raf); }
  if (!embed) {
    $('rp-play').onclick = () => { playing ? (stop(), show()) : play(); };
    $('rp-range').oninput = e => set(+e.target.value);
    $('rp-ch').onchange = e => set(NG.CHAPTERS[+e.target.value].t);
    $('rp-prev').onclick = () => { const k = chapterAt(t); set(NG.CHAPTERS[Math.max(0, NG.CHAPTERS[k].t < t - 1 ? k : k - 1)].t); };
    $('rp-next').onclick = () => { const k = NG.CHAPTERS.findIndex(c => c.t > t + 1); set(k < 0 ? end : NG.CHAPTERS[k].t); };
    $('rp-speed').onchange = e => { speed = +e.target.value; };
    const go = () => { const p = new URLSearchParams(location.search); p.set('run', $('rp-run').value); if ($('rp-caps').value === 'full') p.delete('caps'); else p.set('caps', $('rp-caps').value); p.set('t', Math.round(t)); location.search = p.toString(); };
    $('rp-run').onchange = () => { t = Math.min(t, 1e9); const p = new URLSearchParams(location.search); p.set('run', $('rp-run').value); p.delete('t'); p.delete('m'); location.search = p.toString(); }; $('rp-caps').onchange = go;
  }
  window.addEventListener('message', e => { if (e.data && typeof e.data.ng_t === 'number') set(e.data.ng_t); else if (e.data && e.data.ng_at) set(atOf(e.data.ng_at)); });
  NG.player = { on(f) { subs.push(f); f(NG.fold(t)); }, set, play, stop, get t() { return t; }, embed,
    /* a link to another page of the prototype that opens at the same moment */
    href(page, extra) { return page + '?t=' + Math.round(t) + (q.get('run') ? '&run=' + q.get('run') : '') + (q.get('caps') ? '&caps=' + q.get('caps') : '') + (extra || ''); } };
  window.addEventListener('DOMContentLoaded', () => { if (start !== null) set(start); else if (embed || matchMedia('(prefers-reduced-motion: reduce)').matches) set(NG.CHAPTERS[Math.min(7, NG.CHAPTERS.length - 1)].t); else { set(0, true); play(); } });
})();
