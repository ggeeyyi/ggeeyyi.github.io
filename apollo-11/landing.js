/* Landing study · frame player for #landing-study (classic deferred script, no dependencies) */
(function () {
  'use strict';
  var root = document.getElementById('landing-study');
  if (!root || root.dataset.lsReady) return;
  root.dataset.lsReady = '1';
  root.classList.add('ls-root');

  var FPS = 24;
  var STILLS = [4337, 4338, 4347, 4813, 4883, 4885, 4919, 4975, 4983, 4991];
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function pad(n, l) { n = String(n); while (n.length < l) n = '0' + n; return n; }
  function secs(f) { return (f - 1) / FPS; }
  function clock(f) {
    var ms = Math.round(secs(f) * 1000);
    return pad(Math.floor(ms / 60000), 2) + ':' + pad(Math.floor(ms / 1000) % 60, 2) + '.' + pad(ms % 1000, 3);
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function $(s, el) { return (el || root).querySelector(s); }
  function ic(d) { return '<svg class="ls-ic" viewBox="0 0 18 18" aria-hidden="true">' + d + '</svg>'; }
  var IC_PLAY = ic('<path d="M6 3.8l8.5 5.2L6 14.2z" fill="currentColor"/>');
  var IC_PAUSE = ic('<path d="M6 4v10M12 4v10"/>');
  var IC_PREV = ic('<path d="M11 4L6 9l5 5"/>');
  var IC_NEXT = ic('<path d="M7 4l5 5-5 5"/>');

  /* In the full view of the last grain, the existing 4K crop opens as an inset
     just before the chip enters it at f4971. The film frame itself never moves. */
  var LENS_FROM = 4965, LENS_SRC = 'dust-z';

  /* ---------- content ---------- */
  var TABS = [
    {
      key: 'light', name: 'Fuel warning', a: 4331, b: 4356, start: 4334,
      views: [{ src: 'light', label: 'Panel' }, { src: 'light-z', label: '4K crop' }],
      title: 'The light comes first',
      text: 'A sensor in the tank trips the red DES QTY light. Both gauges still read 06. Nine frames later the lower one drops to 05. The numbers show the percentage remaining.',
      moments: [
        { f: 4338, view: 1, name: 'DES QTY lights', note: 'Both counters read 06', still: 'DES QTY · 4K' },
        { f: 4347, view: 1, name: 'FUEL 06 → 05', note: 'Nine frames later with OXIDIZER at 06', still: 'FUEL 05 · 4K' }
      ],
      stillLabel: { 4337: 'Before the lamp · 4K' },
      marks: {
        0: [
          { x: 53.2, y: 12.6, w: 7.8, h: 6, label: function (f) { return f >= 4338 ? 'DES QTY on' : 'DES QTY'; }, tone: function (f) { return f >= 4338 ? 'red' : ''; } },
          { x: 71.8, y: 24.6, w: 6.8, h: 14.2, below: true, label: function (f) { return f >= 4347 ? 'OX 06 · FUEL 05' : 'OX 06 · FUEL 06'; }, tone: function (f) { return f >= 4347 ? 'lime' : ''; } }
        ],
        1: [
          { x: 19.8, y: 33.4, w: 16, h: 10.2, label: function (f) { return f >= 4338 ? 'DES QTY on · f4338' : 'DES QTY dark'; }, tone: function (f) { return f >= 4338 ? 'red' : ''; } },
          { x: 66, y: 62.6, w: 15.6, h: 14.6, side: true, label: function () { return 'OX 06'; }, tone: function () { return ''; } },
          { x: 66.6, y: 80, w: 15.8, h: 15, side: true, label: function (f) { return f >= 4347 ? 'FUEL 05 · f4347' : 'FUEL 06'; }, tone: function (f) { return f >= 4347 ? 'lime' : ''; } }
        ]
      },
      status: function (f) {
        return 'DES QTY ' + (f >= 4338 ? 'on' : 'dark') + ' · OX 06 · FUEL ' + (f >= 4347 ? '05' : '06');
      },
      graphic: lightChart
    },
    {
      // Playback runs past f4946 into the next tab, so the landing stays one shot.
      key: 'land', name: 'First contact', a: 4798, b: 4946, start: 4798, next: 2,
      views: [{ src: 'land', label: 'Full' }, { src: 'land', label: 'Close', zoom: 1.45, ox: 52, oy: 64 }],
      title: 'Light before weight',
      text: 'A probe lights the blue lamp 70 frames before the right pad takes weight. The forward pad follows two frames later. Play through to the last grain.',
      moments: [
        { f: 4813, view: 0, name: 'Contact light', note: 'First probe touches, two more by 4821', still: 'Lunar contact · 4K' },
        { f: 4883, view: 1, name: 'Right pad loads', note: 'First weight on the surface', still: 'Right pad · 4K' },
        { f: 4885, view: 1, name: 'Forward pad loads', note: 'Two frames after the right pad', still: 'Forward pad · 4K' },
        { f: 4919, view: 0, name: 'Engine cut', note: 'Dust begins to clear', still: 'Engine cut · 4K' }
      ],
      marks: {
        0: landMarks(), 1: landMarks()
      },
      status: function (f) {
        if (f < 4813) return 'Contact light dark';
        if (f < 4883) return 'Contact light on · probe ' + (f >= 4821 ? 3 : f >= 4819 ? 2 : 1) + ' of 3 touching';
        if (f < 4885) return 'Right pad loaded';
        return f < 4919 ? 'Right and forward pads loaded' : 'Engine cut · dust settling';
      },
      graphic: landChart
    },
    {
      key: 'dust', name: 'Last grain', a: 4901, b: 4996, start: 4912,
      views: [{ src: 'dust', label: 'Full' }, { src: 'dust-z', label: '4K crop' }],
      title: 'A last bounce in the dark',
      text: 'Follow the bright chip between the rocks. It strikes the ground, hops once and comes to rest three seconds after the engine cuts out.',
      moments: [
        { f: 4919, view: 0, name: 'Engine cut', note: 'The stream begins to thin', still: 'Engine cut · 4K' },
        { f: 4975, view: 1, name: 'Chip in flight', note: 'Eight frames before the strike', still: 'Chip in flight · 4K' },
        { f: 4983, view: 1, name: 'Impact', note: 'The chip strikes and hops', still: 'Chip impact · 4K' },
        { f: 4991, view: 1, name: 'At rest', note: 'Eight frames after the strike', still: 'Chip at rest · 4K' }
      ],
      marks: {
        0: [
          { x: 53.7, y: 61.1, w: 14.17, h: 14.17, from: LENS_FROM, below: true, label: function (f) { return f < 4971 ? '' : f < 4983 ? 'In flight' : f < 4991 ? 'Impact' : 'At rest'; }, tone: function () { return 'lime'; } }
        ],
        1: [
          { x: 71.6, y: 23, w: 13.4, h: 25, from: 4975, to: 4975, label: function () { return 'In flight · f4975'; }, tone: function () { return 'lime'; } },
          { x: 33.6, y: 64, w: 12.6, h: 30, from: 4983, to: 4983, label: function () { return 'Impact · f4983'; }, tone: function () { return 'lime'; } },
          { x: 26.6, y: 53, w: 12.4, h: 28, from: 4991, to: 4996, label: function () { return 'At rest'; }, tone: function () { return 'lime'; } }
        ]
      },
      status: function (f) {
        if (f < 4919) return 'Engine running';
        if (f < 4983) return 'Engine cut · last chips in flight';
        if (f < 4991) return 'Impact · smaller hop';
        return 'Chip at rest';
      },
      graphic: ballistic
    }
  ];

  function landMarks() {
    return [
      { x: 25, y: 36, w: 25.5, h: 45, from: 4813, to: 4815, label: function () { return 'Contact light on · f4813'; }, tone: function () { return 'blue'; } },
      { x: 21.6, y: 57, w: 33, h: 21, from: 4883, to: 4887, below: true, label: function () { return 'Right pad · f4883'; }, tone: function () { return 'lime'; } },
      { x: 64, y: 39.5, w: 19, h: 11.5, from: 4883, to: 4887, label: function (f) { return f >= 4885 ? 'Forward pad · f4885' : 'Forward pad'; }, tone: function (f) { return f >= 4885 ? 'lime' : ''; } }
    ];
  }

  /* ---------- skeleton ---------- */
  root.innerHTML =
    '<div class="ls-tabs" role="tablist" aria-label="Final seconds studies">' +
    TABS.map(function (t, i) {
      return '<button class="ls-tab" role="tab" id="ls-tab-' + t.key + '" aria-controls="ls-panel" aria-selected="false" tabindex="-1" data-ls-tab="' + i + '">' +
        '<small>0' + (i + 1) + ' · ' + clock(t.a).slice(0, 5) + '</small><span>' + t.name + '</span></button>';
    }).join('') +
    '</div>' +
    '<div class="ls-main" id="ls-panel" role="tabpanel">' +
    '<figure class="ls-view">' +
    '<div class="ls-head">' +
    '<span class="ls-tag" aria-live="off"></span>' +
    '<div class="ls-over"><div class="ls-seg ls-views" role="group" aria-label="View"></div>' +
    '<button type="button" class="ls-chip ls-marktoggle" aria-pressed="true">Marks</button></div>' +
    '</div><div class="ls-stage">' +
    '<div class="ls-zoom"><div class="ls-marks" aria-hidden="true"></div></div>' +
    '<div class="ls-lens" aria-hidden="true"><canvas></canvas><b>4K crop</b></div>' +
    '<div class="ls-surface" tabindex="0" role="group" aria-label="Film frames. Drag or use arrow keys to step, space to play"></div>' +
    '<span class="ls-hint">Drag to scrub</span>' +
    '</div>' +
    '<div class="ls-bar">' +
    '<button type="button" class="ls-btn ls-play" aria-label="Play">' + IC_PLAY + '</button>' +
    '<button type="button" class="ls-btn ls-prev" aria-label="Previous frame">' + IC_PREV + '</button>' +
    '<button type="button" class="ls-btn ls-next" aria-label="Next frame">' + IC_NEXT + '</button>' +
    '<div class="ls-scrub"><div class="ls-ticks"></div><input class="ls-range" type="range" step="1" aria-label="Frame"></div>' +
    '<div class="ls-seg ls-speed" role="group" aria-label="Playback speed">' +
    '<button type="button" data-ls-speed="1" aria-pressed="true">1×</button><button type="button" data-ls-speed="0.25" aria-pressed="false">¼×</button></div>' +
    '</div>' +
    '<figcaption class="ls-foot"><span class="ls-status"></span><span class="ls-acts">' +
    '<button type="button" class="ls-act ls-inspect" hidden>Inspect 4K still</button>' +
    '<button type="button" class="ls-act ls-film">' + IC_PLAY + '<span>Play in film</span></button>' +
    '</span></figcaption>' +
    '</figure>' +
    '<div class="ls-side">' +
    '<h4 class="ls-title"></h4><p class="ls-text"></p>' +
    '<div class="ls-graphic"></div>' +
    '<div class="ls-moments" role="group" aria-label="Key frames"></div>' +
    '</div></div>';

  var el = {
    tabs: [].slice.call(root.querySelectorAll('.ls-tab')),
    stage: $('.ls-stage'), zoom: $('.ls-zoom'), marks: $('.ls-marks'), surface: $('.ls-surface'), lens: $('.ls-lens'),
    tag: $('.ls-tag'), views: $('.ls-views'), markToggle: $('.ls-marktoggle'), hint: $('.ls-hint'),
    play: $('.ls-play'), prev: $('.ls-prev'), next: $('.ls-next'), range: $('.ls-range'), ticks: $('.ls-ticks'),
    speed: $('.ls-speed'), status: $('.ls-status'), inspect: $('.ls-inspect'), film: $('.ls-film'),
    title: $('.ls-title'), text: $('.ls-text'), graphic: $('.ls-graphic'), moments: $('.ls-moments')
  };

  /* ---------- state ---------- */
  var tabIdx = -1, tab = null, viewIdx = 0, frame = 0;
  var playing = false, speed = 1, busy = false, lastTick = 0, raf = 0;
  var warm = false, inView = false, showMarks = true;
  var players = {}, activeCanvas = null, markEls = [], chartApi = null, lensApi = null;
  var turn = 0, cameFrom = -1, primed = false;

  function player(src) {
    if (players[src]) return players[src];
    if (!window.ApolloFrames || typeof window.ApolloFrames.create !== 'function') return null;
    var c = document.createElement('canvas');
    c.className = 'ls-canvas';
    c.setAttribute('aria-hidden', 'true');
    el.zoom.insertBefore(c, el.marks);
    var api;
    try { api = window.ApolloFrames.create(src, c); } catch (e) { c.remove(); return null; }
    players[src] = { canvas: c, api: api };
    return players[src];
  }
  function view() { return tab.views[viewIdx]; }

  function draw() {
    updateUI();
    if (!warm) return Promise.resolve(false);
    var p = player(view().src);
    if (!p) return Promise.resolve(false);
    var out;
    try { out = p.api.show(frame); } catch (e) { return Promise.resolve(false); }
    // The outgoing canvas stays visible until the incoming one has painted.
    var main = Promise.resolve(out).then(function (ok) {
      if (p !== players[view().src]) return false;
      if (ok && activeCanvas !== p.canvas) {
        if (activeCanvas) activeCanvas.classList.remove('ls-on');
        p.canvas.classList.add('ls-on');
        activeCanvas = p.canvas;
      }
      return ok;
    }, function () { return false; });
    return Promise.all([main, drawLens()]).then(function (r) { return r[0]; });
  }
  function lensPlayer() {
    if (!lensApi && window.ApolloFrames) {
      try { lensApi = window.ApolloFrames.create(LENS_SRC, $('canvas', el.lens)); } catch (e) { }
    }
    return lensApi;
  }
  function lensWanted() { return tab.key === 'dust' && viewIdx === 0 && showMarks && frame >= LENS_FROM; }
  function drawLens() {
    var api = lensWanted() && lensPlayer();
    if (!api) { el.lens.classList.remove('ls-on'); return null; }
    return api.show(frame).then(function (ok) {
      if (ok && lensWanted()) el.lens.classList.add('ls-on');
    }, function () { });
  }
  function preload(f) {
    if (!warm) return;
    var p = player(view().src);
    if (p) { try { p.api.preload(clamp(f, tab.a, tab.b)); } catch (e) { } }
  }

  // The two camera sheets overlap. Their playhead always refers to the
  // same film frame, even while the explanatory panel changes underneath.
  function timeSpan() {
    return tab.key === 'light' ? tab : { a: TABS[1].a, b: TABS[2].b };
  }
  function seek(f) {
    cameFrom = -1;
    var span = timeSpan();
    f = clamp(Math.round(f), span.a, span.b);
    if (f > tab.b || f < tab.a) mount(f > tab.b ? 2 : 1, f, 0, true);
    frame = f;
    return draw();
  }

  /* ---------- playback ---------- */
  function setPlaying(on) {
    if (on === playing) return;
    playing = on;
    var run = turn += 1;
    el.play.innerHTML = on ? IC_PAUSE : IC_PLAY;
    root.classList.toggle('ls-playing', on);
    cancelAnimationFrame(raf);
    if (!on) { updateUI(); return; }
    ensureWarm();
    el.hint.classList.add('ls-gone');
    if (frame >= tab.b && tab.next == null) {
      // A run that began at first contact replays from there.
      if (cameFrom >= 0) mount(cameFrom, TABS[cameFrom].a, 0);
      else frame = tab.a;
      cameFrom = -1;
    }
    primeNext();
    busy = true;
    draw().then(function () { if (run === turn) { busy = false; lastTick = performance.now(); } });
    raf = requestAnimationFrame(tick);
  }
  /* The following tab's sheets start downloading as soon as play is pressed. */
  function primeNext() {
    if (primed || tab.next == null) return;
    primed = true;
    var to = TABS[tab.next], p = player(to.views[0].src), lens = lensPlayer();
    if (p && p.api.prime) p.api.prime(tab.b + 1, to.b);
    if (lens && lens.prime) lens.prime(LENS_FROM, to.b);
  }
  /* Paint the next frame out of sight, then change canvas and annotations together. */
  function relay() {
    var run = turn, from = tabIdx, to = tab.next, f = frame + 1, p = player(TABS[to].views[0].src);
    if (!p) { setPlaying(false); return; }
    busy = true;
    p.api.show(f).then(function (ok) {
      if (run !== turn) return;
      if (!ok) { setPlaying(false); return; }
      mount(to, f, 0, true);
      cameFrom = from;
      if (!mq.matches) {
        [el.title.parentElement, el.moments].forEach(function (node) {
          node.animate?.([{opacity: .4}, {opacity: 1}], {duration: 280, easing: 'ease-out'});
        });
      }
      draw().then(function () { if (run === turn) busy = false; });
    });
  }
  function tick(now) {
    if (!playing) return;
    raf = requestAnimationFrame(tick);
    if (busy) return;
    var step = 1000 / FPS / speed;
    if (now - lastTick < step) return;
    lastTick = now - lastTick > step * 2 ? now : lastTick + step;
    if (frame >= tab.b) {
      if (tab.next == null) setPlaying(false); else relay();
      return;
    }
    var run = turn;
    busy = true;
    frame += 1;
    if (frame % 6 === 0) {
      preload(frame + 12);
      // Keep the sheet across the seam decoded while the last second plays.
      if (tab.next != null && frame > tab.b - 30) player(TABS[tab.next].views[0].src)?.api.preload(tab.b + 1);
      if (tab.key === 'dust' && viewIdx === 0 && frame > LENS_FROM - 24 && frame < LENS_FROM) lensPlayer()?.preload(LENS_FROM);
    }
    draw().then(function () { if (run === turn) busy = false; });
  }
  function stepBy(d) { setPlaying(false); ensureWarm(); el.hint.classList.add('ls-gone'); seek(frame + d); }

  /* ---------- UI sync ---------- */
  function updateUI() {
    el.tag.textContent = clock(frame) + ' · f' + frame;
    el.range.value = frame;
    var span = timeSpan();
    el.range.style.setProperty('--p', ((frame - span.a) / (span.b - span.a) * 100) + '%');
    el.range.setAttribute('aria-valuetext', 'Frame ' + frame + ' at ' + clock(frame));
    el.status.textContent = tab.status(frame);
    el.film.dataset.time = secs(frame).toFixed(3);
    el.film.setAttribute('aria-label', 'Play the film from ' + clock(frame));
    el.inspect.hidden = playing || STILLS.indexOf(frame) < 0;
    var action = playing ? 'Pause' : frame >= tab.b && tab.next == null ? 'Replay' : 'Play';
    if (el.play.getAttribute('aria-label') !== action) el.play.setAttribute('aria-label', action);
    for (var i = 0; i < markEls.length; i++) {
      var m = markEls[i], d = m.def;
      var on = showMarks && frame >= (d.from || tab.a) && frame <= (d.to || tab.b);
      m.node.hidden = !on;
      if (on) {
        var l = d.label(frame);
        if (m.text.textContent !== l) m.text.textContent = l;
        m.node.dataset.tone = d.tone(frame) || '';
      }
    }
    var btns = el.moments.children, ticks = el.ticks.children;
    for (var j = 0; j < tab.moments.length; j++) {
      var cur = tab.moments[j].f === frame;
      if (btns[j]) btns[j].setAttribute('aria-pressed', cur ? 'true' : 'false');
      if (ticks[j]) ticks[j].classList.toggle('ls-cur', cur);
    }
    if (chartApi && chartApi.frame) chartApi.frame(frame);
  }

  function buildMarks() {
    el.marks.innerHTML = '';
    markEls = (tab.marks[viewIdx] || []).map(function (d) {
      var n = document.createElement('i');
      n.className = 'ls-mark' + (d.below ? ' ls-below' : '') + (d.side ? ' ls-sidelab' : '');
      if (d.x > 62 && !d.side) n.classList.add('ls-end');
      n.style.cssText = 'left:' + d.x + '%;top:' + d.y + '%;width:' + d.w + '%;height:' + d.h + '%';
      var s = document.createElement('b');
      n.appendChild(s);
      el.marks.appendChild(n);
      return { def: d, node: n, text: s };
    });
  }

  function setView(i) {
    viewIdx = clamp(i, 0, tab.views.length - 1);
    var v = view();
    [].forEach.call(el.views.children, function (b, k) { b.setAttribute('aria-pressed', k === viewIdx ? 'true' : 'false'); });
    if (v.zoom) {
      el.zoom.style.transformOrigin = v.ox + '% ' + v.oy + '%';
      el.zoom.style.transform = 'scale(' + v.zoom + ')';
    } else {
      el.zoom.style.transform = 'none';
    }
    buildMarks();
  }

  /* Swap in a tab's text, marks, ticks and chart. Drawing is left to the caller,
     so playback can cross from one tab to the next without stopping. */
  function mount(i, f, vi, quiet) {
    if (i !== tabIdx) {
      if (chartApi && chartApi.destroy) chartApi.destroy();
      chartApi = null;
      tabIdx = i; tab = TABS[i];
      el.tabs.forEach(function (b, k) {
        b.setAttribute('aria-selected', k === i ? 'true' : 'false');
        b.tabIndex = k === i ? 0 : -1;
      });
      $('#ls-panel').setAttribute('aria-labelledby', 'ls-tab-' + tab.key);
      var span = timeSpan();
      el.range.min = span.a; el.range.max = span.b;
      el.title.textContent = tab.title;
      el.text.textContent = tab.text;
      el.views.innerHTML = tab.views.map(function (v, k) {
        return '<button type="button" data-ls-view="' + k + '" aria-pressed="false">' + v.label + '</button>';
      }).join('');
      el.moments.innerHTML = tab.moments.map(function (m, k) {
        return '<button type="button" class="ls-moment" data-ls-moment="' + k + '" aria-pressed="false">' +
          '<i>' + clock(m.f) + '<br>f' + m.f + '</i><span><strong>' + m.name + '</strong><em>' + m.note + '</em></span></button>';
      }).join('');
      el.ticks.innerHTML = tab.moments.map(function (m, k) {
        var p = (m.f - span.a) / (span.b - span.a);
        return '<button type="button" tabindex="-1" data-ls-moment="' + k + '" style="left:calc(7px + ' + p.toFixed(4) + ' * (100% - 14px))" aria-label="' + m.name + ', frame ' + m.f + '" title="' + m.name + ' · f' + m.f + '"></button>';
      }).join('');
      // Each figure is a different drawing, with its own controls and scale.
      var drawing = el.graphic.cloneNode(false);
      el.graphic.replaceWith(drawing);
      el.graphic = drawing;
      var panel = $('#ls-panel');
      panel.classList.toggle('ls-last', tab.key !== 'light');
      if (tab.key !== 'light') el.stage.closest('.ls-view').after(el.moments);
      else el.graphic.after(el.moments);
      chartApi = tab.graphic(el.graphic, quiet);
      frame = tab.start;
      viewIdx = -1;
    }
    if (vi == null) vi = viewIdx < 0 ? 0 : viewIdx;
    setView(vi);
    if (f != null) frame = clamp(Math.round(f), tab.a, tab.b);
  }

  function select(i, f, vi) {
    setPlaying(false);
    cameFrom = -1;
    mount(i, f, vi);
    draw();
    if (warm) {
      preload(frame + 12);
      if(!navigator.connection?.saveData)preload(tab.moments[0].f);
    }
  }

  function gotoMoment(k) {
    var m = tab.moments[k];
    if (!m) return;
    ensureWarm();
    el.hint.classList.add('ls-gone');
    select(tabIdx, m.f, m.view);
  }

  function ensureWarm() {
    if (warm) return;
    warm = true;
    draw();
    preload(frame + 12);
  }

  /* ---------- analytic graphics ---------- */
  function timeline(host, t, body, aria) {
    var X0 = 64, W = 244;
    function x(f) { return +(X0 + (f - t.a) / (t.b - t.a) * W).toFixed(1); }
    host.innerHTML = '<svg class="ls-chart ls-timeline" viewBox="0 0 320 142" role="img" aria-label="' + aria + '">' +
      body(x) + '<line class="ls-ph" x1="0" x2="0" y1="8" y2="130"/></svg>' +
      '<p class="ls-cap">Drag across the chart to scrub</p>';
    var svg = host.firstChild, ph = svg.querySelector('.ls-ph'), down = false;
    function at(e) {
      var r = svg.getBoundingClientRect();
      var fx = (e.clientX - r.left) / r.width * 320;
      setPlaying(false); ensureWarm();
      seek(t.a + (fx - X0) / W * (t.b - t.a));
    }
    svg.addEventListener('pointerdown', function (e) { down = true; try { svg.setPointerCapture(e.pointerId); } catch (x) { } at(e); });
    svg.addEventListener('pointermove', function (e) { if (down) at(e); });
    svg.addEventListener('pointerup', function () { down = false; });
    svg.addEventListener('pointercancel', function () { down = false; });
    return { frame: function (f) { var px = x(f); ph.setAttribute('x1', px); ph.setAttribute('x2', px); } };
  }
  function rowLabel(y, s) { return '<text class="ls-rl" x="0" y="' + (y + 3) + '">' + s + '</text>'; }
  function guide(px) { return '<line class="ls-guide" x1="' + px + '" x2="' + px + '" y1="12" y2="118"/>'; }
  function bracket(x1, x2, y, s, anchorEnd) {
    return '<path class="ls-br" d="M' + x1 + ' ' + (y - 4) + 'V' + y + 'H' + x2 + 'V' + (y - 4) + '"/>' +
      (anchorEnd ? '<text class="ls-bt" text-anchor="end" x="' + (x1 - 6) + '" y="' + (y + 3) + '">' + s + '</text>'
        : '<text class="ls-bt" x="' + (x2 + 6) + '" y="' + (y + 3) + '">' + s + '</text>');
  }

  function lightChart(host) {
    var t = TABS[0];
    return timeline(host, t, function (x) {
      var a = x(t.a), b = x(t.b), l = x(4338), d = x(4347);
      return guide(l) + guide(d) +
        rowLabel(30, 'DES QTY') + '<path class="ls-off" d="M' + a + ' 30H' + l + '"/><path class="ls-red" d="M' + l + ' 30H' + b + '"/>' +
        '<circle class="ls-reddot" cx="' + l + '" cy="30" r="3.2"/><text class="ls-vt" x="' + (l + 6) + '" y="22">on · f4338</text>' +
        rowLabel(64, 'OXIDIZER') + '<path class="ls-pale" d="M' + a + ' 64H' + b + '"/><text class="ls-vt" x="' + a + '" y="56">06</text>' +
        rowLabel(96, 'FUEL') + '<path class="ls-pale" d="M' + a + ' 96H' + d + '"/><path class="ls-lime" d="M' + d + ' 96V103H' + b + '"/>' +
        '<text class="ls-vt" x="' + a + '" y="88">06</text><text class="ls-vt ls-vlime" x="' + (d + 6) + '" y="96">05 · f4347</text>' +
        bracket(l, d, 128, '9 frames · 0.375 s', true);
    }, 'Timeline. DES QTY lamp lights at frame 4338. FUEL counter changes from 06 to 05 at frame 4347. OXIDIZER stays at 06.');
  }

  function landChart(host) {
    var t = TABS[1];
    return timeline(host, t, function (x) {
      var a = x(t.a), b = x(t.b), p1 = x(4813), p2 = x(4819), p3 = x(4821), r = x(4883), fw = x(4885);
      function tk(px, y, c) { return '<path class="' + c + '" d="M' + px + ' ' + (y - 7) + 'V' + (y + 7) + '"/>'; }
      return '<defs><linearGradient id="ls-lampfade" gradientUnits="userSpaceOnUse" x1="' + p1 + '" x2="' + b + '" y1="0" y2="0"><stop offset="0" stop-color="#8fc2ff"/><stop offset=".5" stop-color="#8fc2ff"/><stop offset="1" stop-color="#8fc2ff" stop-opacity=".15"/></linearGradient></defs>' +
        guide(p1) + guide(r) +
        rowLabel(30, 'PROBES') + '<path class="ls-off" d="M' + a + ' 30H' + b + '"/>' + tk(p1, 30, 'ls-ptick') + tk(p2, 30, 'ls-ptick') + tk(p3, 30, 'ls-ptick') +
        '<text class="ls-vt" x="' + (p3 + 6) + '" y="24">3 touch · f4813 to 4821</text>' +
        rowLabel(64, 'LAMP') + '<path class="ls-off" d="M' + a + ' 64H' + p1 + '"/><path class="ls-blue" stroke="url(#ls-lampfade)" d="M' + p1 + ' 64H' + b + '"/>' +
        '<circle class="ls-bluedot" cx="' + p1 + '" cy="64" r="3.2"/><text class="ls-vt" x="' + (p1 + 6) + '" y="56">on · f4813</text>' +
        rowLabel(96, 'PADS') + '<path class="ls-off" d="M' + a + ' 96H' + b + '"/>' + tk(r, 96, 'ls-ltick') + tk(fw, 96, 'ls-ltick') +
        '<text class="ls-vt ls-vlime" x="' + (fw + 6) + '" y="92">right 4883</text><text class="ls-vt ls-vlime" x="' + (fw + 6) + '" y="104">forward 4885</text>' +
        bracket(p1, r, 128, '70 frames · 2.917 s');
    }, 'Timeline. Probes touch from frame 4813 to 4821 and the contact lamp lights at 4813. Right pad loads at 4883 and forward pad at 4885.');
  }

  function ballistic(host, quiet) {
    var VH = 0.295, T = 15.9 / FPS, GM = 1.62, GE = 9.81, VZ = GM * T / 2;
    var X0 = 22, Y0 = 138, S = 1400, SLOW = 4;
    function body(g) { var tf = 2 * VZ / g; return { g: g, t: tf, r: VH * tf, h: VZ * VZ / (2 * g) }; }
    var B = { moon: body(GM), earth: body(GE) };
    function pt(g, t) { return [X0 + VH * t * S, Y0 - (VZ * t - 0.5 * g * t * t) * S]; }
    function path(b) {
      var d = '';
      for (var i = 0; i <= 48; i++) { var p = pt(b.g, b.t * i / 48); d += (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
      return d;
    }
    var mApex = pt(GM, B.moon.t / 2), eEnd = pt(GE, B.earth.t);
    host.innerHTML =
      '<div class="ls-model-head"><span class="ls-kicker">Illustrative model</span>' +
      '<div class="ls-seg ls-grav" role="group" aria-label="Gravity"><button type="button" data-ls-g="moon" aria-pressed="true">Moon</button><button type="button" data-ls-g="earth" aria-pressed="false">Earth</button></div></div>' +
      '<svg class="ls-chart ls-ballistic" viewBox="0 0 320 166" role="img" aria-label="Side view of one ballistic hop under lunar and Earth gravity from the same launch">' +
      '<path class="ls-ground" d="M6 ' + Y0 + 'H314"/>' +
      '<path class="ls-ghost" data-b="moon" d="' + path(B.moon) + '"/><path class="ls-ghost" data-b="earth" d="' + path(B.earth) + '"/>' +
      '<text class="ls-vt" data-l="moon" text-anchor="middle" x="' + mApex[0].toFixed(1) + '" y="' + (mApex[1] - 6).toFixed(1) + '">Moon · 1.62 m/s²</text>' +
      '<text class="ls-vt" data-l="earth" x="' + (eEnd[0] + 8).toFixed(1) + '" y="' + (Y0 - 8) + '">Earth · 9.81 m/s²</text>' +
      '<path class="ls-arc" pathLength="1" d=""/>' +
      '<circle class="ls-land" r="2.2" cx="' + X0 + '" cy="' + Y0 + '"/>' +
      '<circle class="ls-dot" r="4" cx="' + X0 + '" cy="' + Y0 + '"/>' +
      '<path class="ls-br" d="M' + X0 + ' ' + (Y0 + 10) + 'v5h70v-5"/><text class="ls-bt" x="' + (X0 + 76) + '" y="' + (Y0 + 18) + '">5 cm</text>' +
      '<text class="ls-bt ls-tread" text-anchor="end" x="314" y="' + (Y0 + 18) + '">t 0.000 s</text>' +
      '</svg>' +
      '<dl class="ls-stats"><div><dt>Flight</dt><dd data-s="t"></dd></div><div><dt>Range</dt><dd data-s="r"></dd></div><div><dt>Apex</dt><dd data-s="h"></dd></div></dl>' +
      '<p class="ls-formula">r = v<sub>h</sub>·t &nbsp; z = v<sub>z</sub>·t − ½·g·t²</p>' +
      '<p class="ls-cap">The diagram switches gravity for the same launch on level ground. Both arcs ignore drag and use 0.295 m/s across and 0.537 m/s up. Shown at ¼ speed.</p>';
    var svg = host.querySelector('svg'), arc = svg.querySelector('.ls-arc'), dot = svg.querySelector('.ls-dot'),
      land = svg.querySelector('.ls-land'), tread = svg.querySelector('.ls-tread');
    var which = 'moon', anim = 0, alive = true;
    function put(p) {
      var b = B[which], t = b.t * p, q = pt(b.g, t);
      dot.setAttribute('cx', q[0].toFixed(1)); dot.setAttribute('cy', q[1].toFixed(1));
      arc.style.strokeDashoffset = String(1 - p);
      tread.textContent = 't ' + (t + 1e-10).toFixed(3) + ' s';
    }
    function run(still) {
      cancelAnimationFrame(anim);
      var b = B[which], e = pt(b.g, b.t);
      arc.setAttribute('d', path(b));
      land.setAttribute('cx', e[0].toFixed(1));
      [].forEach.call(host.querySelectorAll('[data-ls-g]'), function (n) { n.setAttribute('aria-pressed', n.dataset.lsG === which ? 'true' : 'false'); });
      [].forEach.call(svg.querySelectorAll('[data-b]'), function (n) { n.classList.toggle('ls-sel', n.dataset.b === which); });
      [].forEach.call(svg.querySelectorAll('[data-l]'), function (n) { n.classList.toggle('ls-vlime', n.dataset.l === which); });
      host.querySelector('[data-s=t]').textContent = (b.t + 1e-10).toFixed(3) + ' s';
      host.querySelector('[data-s=r]').textContent = (b.r * 100).toFixed(1) + ' cm';
      host.querySelector('[data-s=h]').textContent = (b.h * 100).toFixed(1) + ' cm';
      if (still || mq.matches) { put(1); return; }
      var t0 = performance.now(), dur = b.t * SLOW * 1000;
      (function loop(now) {
        if (!alive) return;
        var p = clamp((now - t0) / dur, 0, 1);
        put(p);
        if (p < 1) anim = requestAnimationFrame(loop);
      })(t0);
    }
    host.addEventListener('click', onClick);
    function onClick(e) {
      var g = e.target.closest('[data-ls-g]');
      if (g) { which = g.dataset.lsG; run(); }
      else if (e.target.closest('.ls-ballistic')) run();
    }
    // While the film carries on beside it, the diagram arrives already drawn.
    run(quiet);
    return {
      destroy: function () { alive = false; cancelAnimationFrame(anim); host.removeEventListener('click', onClick); }
    };
  }

  /* ---------- events ---------- */
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || !root.contains(b)) return;
    if (b.dataset.lsTab != null) { ensureWarm(); select(+b.dataset.lsTab); }
    else if (b.dataset.lsMoment != null) gotoMoment(+b.dataset.lsMoment);
    else if (b.dataset.lsView != null) { ensureWarm(); select(tabIdx, null, +b.dataset.lsView); }
    else if (b.dataset.lsSpeed != null) {
      speed = +b.dataset.lsSpeed;
      [].forEach.call(el.speed.children, function (n) { n.setAttribute('aria-pressed', n === b ? 'true' : 'false'); });
    }
    else if (b === el.play) setPlaying(!playing);
    else if (b === el.prev) stepBy(-1);
    else if (b === el.next) stepBy(1);
    else if (b === el.markToggle) {
      showMarks = !showMarks;
      b.setAttribute('aria-pressed', showMarks ? 'true' : 'false');
      if (playing) updateUI(); else draw();
    }
    else if (b === el.inspect) {
      setPlaying(false);
      var label = 'Frame ' + frame + ' · 4K';
      tab.moments.forEach(function (m) { if (m.f === frame && m.still) label = m.still; });
      if (tab.stillLabel && tab.stillLabel[frame]) label = tab.stillLabel[frame];
      window.dispatchEvent(new CustomEvent('apollo:inspect', { detail: { src: 'assets/detail/' + frame + '.webp', label: label } }));
    }
    else if (b === el.film) setPlaying(false);
  });

  el.tabs.forEach(function (b, i) {
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (e.key === 'Home') d = -i; else if (e.key === 'End') d = TABS.length - 1 - i; else if (!d) return;
      e.preventDefault();
      var n = (i + d + TABS.length) % TABS.length;
      ensureWarm(); select(n); el.tabs[n].focus();
    });
  });

  el.range.addEventListener('input', function () { setPlaying(false); ensureWarm(); el.hint.classList.add('ls-gone'); seek(+el.range.value); });

  el.surface.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft') stepBy(e.shiftKey ? -10 : -1);
    else if (k === 'ArrowRight') stepBy(e.shiftKey ? 10 : 1);
    else if (k === 'Home') stepBy(timeSpan().a - frame);
    else if (k === 'End') stepBy(timeSpan().b - frame);
    else if (k === ' ' || k === 'Enter') setPlaying(!playing);
    else return;
    e.preventDefault();
  });

  /* drag / swipe scrub on the picture, tap toggles play */
  var drag = null;
  el.surface.addEventListener('pointerdown', function (e) {
    if (e.button) return;
    drag = { x: e.clientX, f: frame, moved: false, id: e.pointerId };
  });
  el.surface.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(dx) < 6) return;
      drag.moved = true; drag.x = e.clientX; dx = 0;
      try { el.surface.setPointerCapture(e.pointerId); } catch (x) { }
      setPlaying(false); ensureWarm();
      el.hint.classList.add('ls-gone');
      root.classList.add('ls-dragging');
    }
    var span = timeSpan(), ppf = Math.max(2, el.surface.clientWidth / (span.b - span.a + 1));
    var f = clamp(drag.f + Math.round(dx / ppf), span.a, span.b);
    if (f !== frame) seek(f);
  });
  function endDrag(e) {
    if (!drag) return;
    var tap = !drag.moved && e.type === 'pointerup';
    drag = null;
    root.classList.remove('ls-dragging');
    if (tap) setPlaying(!playing);
  }
  el.surface.addEventListener('pointerup', endDrag);
  el.surface.addEventListener('pointercancel', endDrag);

  /* outside links */
  window.addEventListener('apollo:landing', function (e) {
    var d = e.detail || {}, i = -1, f = d.frame == null ? null : +d.frame;
    TABS.forEach(function (t, k) { if (t.key === d.key) i = k; });
    if (i < 0 && f != null) TABS.forEach(function (t, k) { if (f >= t.a && f <= t.b && i < 0) i = k; });
    if (i < 0) return;
    ensureWarm();
    var vi = null;
    if (f != null && !isNaN(f)) TABS[i].moments.forEach(function (m) { if (m.f === f) vi = m.view; });
    else f = null;
    select(i, f, vi == null && i !== tabIdx ? 0 : vi);
    el.hint.classList.add('ls-gone');
  });

  /* pause when hidden, covered by a dialog, or scrolled away */
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPlaying(false); });
  if (window.MutationObserver) {
    var mo = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) if (list[i].target.open) { setPlaying(false); return; }
    });
    [].forEach.call(document.querySelectorAll('dialog'), function (d) { mo.observe(d, { attributes: true, attributeFilter: ['open'] }); });
  }
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (en) {
      inView = en[en.length - 1].isIntersecting;
      if (!inView) setPlaying(false);
    }, { threshold: 0.05 }).observe(el.stage);
    var lazy = new IntersectionObserver(function (en) {
      if (en.some(function (x) { return x.isIntersecting; })) { lazy.disconnect(); ensureWarm(); }
    }, { rootMargin: '600px 0px' });
    lazy.observe(root);
  } else {
    setTimeout(ensureWarm, 0);
  }

  select(0);
})();
