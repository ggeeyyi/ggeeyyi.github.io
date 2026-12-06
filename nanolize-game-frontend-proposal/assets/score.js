/* The score of a replay: what happened, when. One row per kind of event (the page's own words for kinds), one mark
   per event, steps left to right. It needs nothing but the events a page reports, so it fits any game: a shooter, a
   card game, a text adventure. Two replays of one seed are laid on the same rows, one above the other: where their
   marks stop agreeing, they have parted.
   NG.score(box) → {set(runs, opts), head(step)}   runs: [{events, ticks}] (one or two)
   opts: {from, to, part (the step they part), pick (an element id: its events in the colour of a selection), names: [a, b]} */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h, MAXR = 12;
  let INK = null; const inks = () => { if (INK) return INK; const cs = getComputedStyle(document.documentElement), v = (n, d) => cs.getPropertyValue(n).trim() || d;
    return INK = { ink: v('--ink', '#F2F4F5'), ink2: v('--ink-2', '#B5BBC1'), ink3: v('--ink-3', '#7C848B'), line: v('--line-2', '#1D2125'), info: v('--info', '#248FFF'), mono: v('--mono', 'monospace') }; };
  NG.score = function (box, small) { const ROW = small ? 9 : 15, GUT = small ? 6 : 86; const cv = h('canvas.sc-cv'), head = h('i.sc-head'), wrap = h('div.sc', [cv, head]); box.append(wrap); let runs = [], o = {}, x0 = 0, x1 = 1, rows = [];
    function draw() { const c = inks(), dpr = Math.min(2, window.devicePixelRatio || 1), W = wrap.clientWidth || 600; if (!runs.length || !W) return;
      const seen = {}; rows = []; runs.forEach(r => r.events.forEach(e => { if (!seen[e.kind]) { seen[e.kind] = 1; rows.push(e.kind); } })); const other = rows.length > MAXR; if (other) rows = rows.slice(0, MAXR - 1).concat(['other']);
      const idx = {}; rows.forEach((k, i) => { idx[k] = i; }); const rowOf = e => idx[e.kind] !== undefined ? idx[e.kind] : rows.length - 1, two = runs.length > 1, H = rows.length * ROW + (small ? 2 : 18);
      wrap.style.height = H + 'px'; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      x0 = o.from || 0; x1 = o.to || Math.max.apply(null, runs.map(r => r.ticks || 1)); const X = s => GUT + (s - x0) / Math.max(1, x1 - x0) * (W - GUT - 8);
      g.font = '500 10px ' + c.mono; g.textBaseline = 'middle'; rows.forEach((k, i) => { const y = i * ROW + ROW / 2; g.fillStyle = c.ink3; g.textAlign = 'right'; if (!small) g.fillText(k.length > 12 ? k.slice(0, 11) + '…' : k, GUT - 10, y); g.strokeStyle = c.line; g.lineWidth = 1; g.beginPath(); g.moveTo(GUT, y + .5); g.lineTo(W - 8, y + .5); g.stroke(); });
      const key = e => e.step + '|' + e.kind + '|' + e.text, both = two ? new Set(runs[0].events.map(key)) : null, inB = two ? new Set(runs[1].events.map(key)) : null;
      runs.forEach((r, k) => r.events.forEach(e => { if (e.step < x0 || e.step > x1) return; const shared = two && (k === 0 ? inB.has(key(e)) : both.has(key(e))), y = rowOf(e) * ROW + (two ? (k === 0 ? 1 : ROW / 2 + .5) : 2), hh = two ? ROW / 2 - 2 : ROW - 5;
        g.fillStyle = o.pick && e.element === o.pick ? c.info : shared ? c.ink3 : two ? c.ink : c.ink2; g.globalAlpha = shared ? .55 : 1; g.fillRect(Math.round(X(e.step)), y, 1.5, hh); })); g.globalAlpha = 1;
      const ay = rows.length * ROW + 9; g.fillStyle = c.ink3; if (!small) { g.textAlign = 'left'; g.fillText('step ' + x0, GUT, ay); g.textAlign = 'right'; g.fillText(String(x1), W - 8, ay); }
      if (two && o.names) { g.textAlign = 'center'; g.fillText('upper marks: ' + o.names[0] + ' · lower: ' + o.names[1], GUT + (W - GUT - 8) / 2, ay); }
      if (o.part !== null && o.part !== undefined && o.part >= x0 && o.part <= x1) { const x = Math.round(X(o.part)) + .5; g.strokeStyle = c.ink; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, rows.length * ROW); g.stroke(); }
      head.style.height = rows.length * ROW + 'px'; }
    new ResizeObserver(draw).observe(wrap);
    return { el: wrap, set(r, opts) { runs = r || []; o = opts || {}; draw(); },
      head(step) { const W = wrap.clientWidth; if (!W || step < x0 || step > x1) { head.hidden = true; return; } head.hidden = false; head.style.left = (GUT + (step - x0) / Math.max(1, x1 - x0) * (W - GUT - 8)) + 'px'; } }; };
})();
