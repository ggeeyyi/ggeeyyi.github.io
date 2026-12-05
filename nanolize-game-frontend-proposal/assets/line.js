/* "The line": the one persistent picture of a nanogame run, for the simple page.
   Left, the kernel: every rule card a star (written → in the kernel → cited by an expectation → verified at the
   freeze). Right, one row per element: its ladder from L0 (the kernel's edge) to the reference level. The line
   runs down the rows through the level the kernel runs at: straight on the reference from R2, stepping inward
   row by row in R5, the delivered boundary at R6. What it leaves behind is handed to diffusion (soft light).
   Form says the side (crisp = kernel, soft = diffusion); colour says the state. 2D canvas, no library. */
(function () {
  'use strict';
  const NG = window.NG, rec = NG.rec, L = rec.layout;
  const INK = { dim: [206, 214, 232], white: [230, 236, 255], dgreen: [104, 164, 14], green: [118, 185, 0], pale: [214, 234, 178], blue: [122, 182, 255], yellow: [253, 213, 6], red: [230, 54, 78], grey: [127, 131, 134] };
  const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  const sprites = {};
  function sprite(c) { const k = c.join(); if (sprites[k]) return sprites[k]; const s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, rgba(c, .9)); gr.addColorStop(.25, rgba(c, .35)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return sprites[k] = s; }

  /* opt.screen: the left half is the game's own screen (game.js, paint.js) instead of the field of rule stars:
     a sketch from the cards in R1, the kernel's state in R2, the white-box page from R3, the same page at the
     kernel's levels as the line moves in R5, the finished look once delivered. The rules become a strip under it. */
  NG.mountLine = function (box, opt) {
    opt = opt || {}; const PO = window.PO;
    const cv = document.createElement('canvas'), labels = document.createElement('div'), card = document.createElement('div'), scv = document.createElement('canvas'), looks = document.createElement('div');
    cv.className = 'ln-canvas'; labels.className = 'ln-labels'; card.className = 'ng-hover ln-card'; card.hidden = true; scv.className = 'ln-screen'; scv.hidden = true; looks.className = 'ng-seg ln-look'; looks.hidden = true; box.append(cv, labels, card);
    const tabs = document.createElement('div'); tabs.className = 'ng-seg ln-tabs'; tabs.hidden = true; let tab = 'game';
    if (opt.screen) { box.append(scv, looks, tabs); tabs.innerHTML = '<button type="button" data-k="game" aria-pressed="true">Game</button><button type="button" data-k="line" aria-pressed="false">Boundary</button>'; looks.innerHTML = '<button type="button" data-k="final" aria-pressed="true">Finished look</button><button type="button" data-k="white" aria-pressed="false">White-box</button>'; }
    let reel = null, scap = null, lookPick = 'final';
    const CARD_OF = {}; rec.cards.forEach((c, i) => { let on = false; rec.rules.forEach(r => { if (r.id === c.first) on = true; if (on) CARD_OF[r.id] = i; if (r.id === c.last) on = false; }); });
    const g = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, v = null, geo = null, hover = null, emph = null, raf = 0, t0 = performance.now();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    function layout() {
      const r = box.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      const phone = W < 760, G = { phone, rule: {}, rowY: {}, rung: {}, pitch: 0, screen: null };
      const rows = (top, bot, a, b) => { const n = rec.elements.length, groups = rec.dimensions.length, gap = 0.75, pitch = (bot - top) / (n + gap * (groups - 1)); let gi = -1, prev = null;
        rec.elements.forEach((e, i) => { if (e.dimension !== prev) { gi++; prev = e.dimension; } G.rowY[e.id] = top + pitch * (i + gap * gi + 0.5); const k = e.levels.length; G.rung[e.id] = e.levels.map((_, j) => a + (b - a) * j / (k - 1)); }); return pitch; };
      if (opt.screen && !phone) { const top = 30, sw = Math.min(W * 0.58, (H - top - 40) * 1.5), sh = sw / 1.5, lx = sw + Math.max(26, W * 0.03), a = lx + Math.min(214, (W - lx) * 0.44), b = W - 52;
        const pitch = rows(top + 14, Math.max(top + 240, Math.min(H, top + sh + 34)), a, b), tot = 59 + 8 * 1.6;
        rec.rules.forEach((r, i) => G.rule[r.id] = [8 + (i + CARD_OF[r.id] * 1.6) / tot * (sw - 16), top + sh + 20]);
        Object.assign(G, { xStar: null, xLabel: lx, xL0: a, xRef: b, xTag: b + 12, pitch, s: 1, capY: top - 14, xKernel: 2, xEnd: W, screen: [0, top, sw, sh] });
      } else if (opt.screen && (H >= 560 || tab === 'game')) { const both = H >= 560, sh = both ? Math.min(W / 1.5, H - 330) : Math.min(W / 1.5, H - 84), sw = sh * 1.5, y0 = (both ? 0 : 30) + sh + 16;   // a phone: both if they fit, else one at a time
        rec.rules.forEach((r, i) => G.rule[r.id] = [18 + (i % 20) * (W - 36) / 19, y0 + Math.floor(i / 20) * 12 + (i % 2) * 3]);
        const pitch = both ? rows(y0 + 66, H * 0.99, W * 0.56, W * 0.84) : 0;
        Object.assign(G, { xStar: null, xLabel: 14, xL0: W * 0.56, xRef: W * 0.84, xTag: W * 0.87, pitch, s: 1, capY: both ? y0 + 50 : 12, xKernel: 14, xEnd: W - 14, screen: [(W - sw) / 2, both ? 0 : 30, sw, sh], noRows: !both, tabs: !both });
      } else if (!phone) { const s = Math.min(W / 1200, H / 600), ox = (W - 1200 * s) / 2, oy = (H - 600 * s) / 2; const X = x => ox + x * s, Y = y => oy + y * s;
        rec.rules.forEach(r => G.rule[r.id] = [X(r.x), Y(r.y)]); rec.elements.forEach(e => { G.rowY[e.id] = Y(rec.rowY[e.id]); G.rung[e.id] = rec.rungX[e.id].map(X); });
        Object.assign(G, { xStar: X(L.rows.xStar), xLabel: X(L.rows.xLabel), xL0: X(L.rows.xL0), xRef: X(L.rows.xReference), xTag: X(L.rows.xTag), pitch: L.rows.pitch * s, s, capY: Y(34), xKernel: X(60), xEnd: X(1198) });
      } else { const top = H * 0.2, bot = H * 0.97, n = rec.elements.length, groups = rec.dimensions.length, gap = 0.75, pitch = (bot - top) / (n + gap * (groups - 1)); let gi = -1, prev = null;
        rec.elements.forEach((e, i) => { if (e.dimension !== prev) { gi++; prev = e.dimension; } G.rowY[e.id] = top + pitch * (i + gap * gi + 0.5); const a = W * 0.56, b = W * 0.84, k = e.levels.length; G.rung[e.id] = e.levels.map((_, j) => a + (b - a) * j / (k - 1)); });
        rec.rules.forEach((r, i) => G.rule[r.id] = [18 + (i % 20) * (W - 36) / 19, H * 0.05 + Math.floor(i / 20) * Math.min(16, H * 0.035) + (i % 2) * 3]);
        Object.assign(G, { xStar: null, xLabel: 14, xL0: W * 0.56, xRef: W * 0.84, xTag: W * 0.87, pitch, s: 1, capY: H * 0.172, xKernel: 14, xEnd: W - 14 }); }
      if (opt.screen && phone && !G.screen) G.tabs = true; tabs.hidden = !G.tabs;
      geo = G; if (G.screen) { scv.style.left = G.screen[0] + 'px'; scv.style.top = G.screen[1] + 'px'; scv.style.width = G.screen[2] + 'px'; scv.style.height = G.screen[3] + 'px'; looks.style.left = (G.screen[0] + G.screen[2]) + 'px'; looks.style.top = (phone ? G.screen[3] - 34 : G.capY) + 'px'; }
      buildLabels(); if (v) { tags(); screen(v); } draw();
    }
    function buildLabels() {
      labels.innerHTML = ''; const G = geo; let prev = null;
      const put = (cls, x, y, text, id) => { const e = document.createElement('span'); e.className = cls; e.style.left = x + 'px'; e.style.top = y + 'px'; e.textContent = text; if (id) e.dataset.id = id; labels.append(e); return e; };
      if (G.screen) scap = put('ln-cap ln-scap', G.xKernel, G.capY, ''); else put('ln-cap', G.xKernel, G.phone ? 4 : G.capY, 'kernel · rule cards'); if (G.noRows) return; put('ln-cap ln-cap-c', G.xL0, G.capY, 'L0'); put('ln-cap ln-cap-c', G.xRef, G.capY, 'reference'); if (!G.phone && !G.screen && G.xEnd - G.xRef > 125) put('ln-cap ln-cap-r', G.xEnd, G.capY, 'diffusion');
      rec.elements.forEach(e => { const y = G.rowY[e.id];
        if (e.dimension !== prev) { prev = e.dimension; put('ln-dim', G.xLabel, y - G.pitch * (G.phone ? 0.98 : 0.92), e.dimension); }
        put('ln-name', G.xLabel, y, (G.phone ? '' : e.id + ' ') + e.name, e.id); put('ln-tag', G.xTag, y, '', e.id); });
    }
    function stateOfRow(el) {                         // the element's own point and line: one state word
      if (!el.listed) return 'none'; if (el.flag === 'refused') return 'refused'; if (Object.values(el.status).includes('void')) return 'void'; if (el.measuring) return 'measuring';
      if (v.r5.plan && el.settled && v.r5.look) return (el.basis === 'conservative' || el.basis === 'uncovered' || Object.values(el.status).some(s => s === 'uncertain' || s === 'uncovered')) ? 'unsure' : (v.msState.r5 === 'done' ? 'final' : 'settled');
      return el.line ? (v.msState.r4 === 'done' ? 'frozen' : 'kernel') : 'listed';
    }
    const ROWC = { listed: [INK.dim, .5], kernel: [INK.white, .85], frozen: [INK.white, 1], measuring: [INK.blue, 1], settled: [INK.dgreen, 1], final: [INK.green, 1], unsure: [INK.yellow, .95], void: [INK.red, 1], refused: [INK.red, 1] };

    function draw() {
      if (!v || !geo) return; const G = geo, now = (performance.now() - t0) / 1000, beat = calm || v.blocked ? .7 : .55 + .45 * Math.sin(now * 2.4);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
      const hovEl = hover && hover.el, hovRule = hover && hover.rule, lit = emph;
      const quiet = id => (lit && !lit.has(id)) ? .25 : 1;
      // links: a card to the elements that read it
      if (!G.phone && G.xStar !== null) { g.lineWidth = 1; rec.rules.forEach(r => { if (!v.rules[r.id]) return; const p = G.rule[r.id];
        r.elements.forEach(id => { if (!v.elements[id].listed) return; const on = hovEl === id || hovRule === r.id; g.strokeStyle = rgba(INK.dim, on ? .5 : .06 * quiet(r.id)); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(G.xStar, G.rowY[id]); g.stroke(); }); }); }
      // rule cards
      rec.rules.forEach(r => { const s = v.rules[r.id]; if (!s) return; const p = G.rule[r.id], flag = v.ruleFlag[r.id], q = quiet(r.id) * (hovEl && !r.elements.includes(hovEl) ? .35 : 1);
        const c = flag === 'issue' ? INK.red : s >= 4 ? INK.green : s === 3 ? INK.dgreen : s === 2 ? INK.white : INK.dim, a = (s === 1 ? .5 : s === 2 ? .85 : s === 3 ? .95 : 1) * q, R = (s >= 4 ? 9 : s === 3 ? 7.5 : s === 2 ? 6 : 4.5) * (G.phone || G.screen ? .8 : 1);
        g.globalAlpha = a; g.drawImage(sprite(c), p[0] - R, p[1] - R, R * 2, R * 2); g.globalAlpha = 1; g.fillStyle = rgba(s >= 4 && flag !== 'issue' ? INK.pale : c, a); g.beginPath(); g.arc(p[0], p[1], G.phone ? 1 : 1.25, 0, 7); g.fill();
        if (flag === 'waived') { g.strokeStyle = rgba(INK.yellow, .9 * q); g.lineWidth = 1; g.beginPath(); g.arc(p[0], p[1], 4.5, 0, 7); g.stroke(); }
        if (hovRule === r.id) { g.strokeStyle = rgba(INK.white, .9); g.lineWidth = 1; g.beginPath(); g.arc(p[0], p[1], 7, 0, 7); g.stroke(); } });
      // rows
      let prevX = null, prevY = null;
      if (!G.noRows) rec.elements.forEach(e => { const el = v.elements[e.id], st = stateOfRow(el); if (st === 'none') { prevX = null; return; }
        const y = G.rowY[e.id], xs = G.rung[e.id], ref = xs.length - 1, [c, a0] = ROWC[st], q = quiet(e.id), a = a0 * q, k = el.lineIndex, pulse = st === 'measuring' ? beat : 1;
        if (G.xStar !== null) { const R = st === 'final' ? 11 : st === 'listed' ? 6 : 8; g.globalAlpha = a * pulse; g.drawImage(sprite(c), G.xStar - R, y - R, R * 2, R * 2); g.globalAlpha = 1; g.fillStyle = rgba(st === 'final' ? INK.pale : c, a); g.beginPath(); g.arc(G.xStar, y, 1.8, 0, 7); g.fill(); }
        g.lineWidth = 1;
        if (k === null) { g.setLineDash([2, 4]); g.strokeStyle = rgba(INK.grey, .55 * q); g.beginPath(); g.moveTo(xs[0], y); g.lineTo(xs[ref], y); g.stroke(); g.setLineDash([]); }
        else { g.strokeStyle = rgba(c, .75 * a * pulse); g.beginPath(); g.moveTo(xs[0], y); g.lineTo(xs[k], y); g.stroke();                       // the kernel's reach: crisp
          if (k < ref) { const hz = st === 'final' || st === 'settled' ? INK.green : c, hh = Math.max(7, G.pitch * .34);                                   // handed to diffusion: soft
            const gr = g.createLinearGradient(0, y - hh, 0, y + hh); gr.addColorStop(0, rgba(hz, 0)); gr.addColorStop(.5, rgba(hz, .2 * q)); gr.addColorStop(1, rgba(hz, 0)); g.fillStyle = gr; g.fillRect(xs[k] + 2, y - hh, xs[ref] - xs[k] - 2, hh * 2);
            g.strokeStyle = rgba(hz, .12 * q); g.setLineDash([1, 5]); g.beginPath(); g.moveTo(xs[k], y); g.lineTo(xs[ref], y); g.stroke(); g.setLineDash([]); } }
        xs.forEach((x, j) => { const s = el.levels[e.levels[j].id];
          if (j === ref) { g.strokeStyle = rgba(k === null ? INK.grey : INK.white, (k === null ? .6 : .8) * q); g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.stroke(); return; }
          if (s === 'listed') { g.setLineDash([1.5, 2]); g.strokeStyle = rgba(INK.grey, .8 * q); g.beginPath(); g.arc(x, y, 2.8, 0, 7); g.stroke(); g.setLineDash([]); }
          else if (s === 'switched' || s === 'frozen') { g.fillStyle = rgba(INK.white, (s === 'frozen' ? .95 : .75) * q); g.beginPath(); g.arc(x, y, 1.9, 0, 7); g.fill(); }
          else if (s === 'failing' || s === 'void') { g.globalAlpha = q; g.drawImage(sprite(INK.red), x - 8, y - 8, 16, 16); g.globalAlpha = 1; g.strokeStyle = rgba(INK.red, q); g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.stroke(); }
          else if (s === 'measuring') { g.globalAlpha = beat * q; g.drawImage(sprite(INK.blue), x - 11, y - 11, 22, 22); g.globalAlpha = 1; g.strokeStyle = rgba(INK.blue, q); g.beginPath(); g.arc(x, y, 3 + (calm ? 0 : 1.5 * beat), 0, 7); g.stroke(); }
          else if (s === 'equivalent') { g.globalAlpha = .9 * q; g.drawImage(sprite(INK.green), x - 9, y - 9, 18, 18); g.globalAlpha = 1; }                                                          // a soft bloom
          else if (s === 'effect') { g.fillStyle = rgba(INK.white, .95 * q); g.fillRect(x - 1.25, y - 6, 2.5, 12); }                                                                                  // a crisp stop
          else if (s === 'uncertain' || s === 'uncovered') { g.strokeStyle = rgba(INK.yellow, .95 * q); g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.stroke(); } });
        if (k !== null) { const x = xs[k], h = G.pitch * .5, lc = st === 'kernel' || st === 'frozen' ? INK.white : c;                                         // the line
          if (prevX !== null) { g.strokeStyle = rgba(lc, .22 * q); g.beginPath(); g.moveTo(prevX, prevY); g.lineTo(prevX, (prevY + y - h) / 2 + h / 2); g.lineTo(x, (prevY + y - h) / 2 + h / 2); g.lineTo(x, y - h); g.stroke(); }
          g.strokeStyle = rgba(lc, a * pulse); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x, y + h); g.stroke(); g.lineWidth = 1;
          if (st === 'unsure') { g.strokeStyle = rgba(INK.yellow, .95 * q); g.beginPath(); g.arc(x, y, 6, 0, 7); g.stroke(); }
          if (st === 'refused') { g.strokeStyle = rgba(INK.red, .95); g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); }
          prevX = x; prevY = y + h; }
        if (hovEl === e.id) { g.strokeStyle = rgba(INK.white, .25); g.strokeRect(G.xLabel - 6, y - G.pitch * .46, G.xTag + 46 - G.xLabel, G.pitch * .92); } });
      g.globalCompositeOperation = 'source-over';
    }
    function tags() {
      labels.querySelectorAll('.ln-name').forEach(n => { const el = v.elements[n.dataset.id]; n.classList.toggle('is-off', !el.listed); n.classList.toggle('is-live', el.measuring); });
      labels.querySelectorAll('.ln-tag').forEach(n => { const el = v.elements[n.dataset.id]; let s = '', cls = '';
        if (el.line && v.r5.plan) { const isD = el.cls === 'D' && el.lineIndex === 0, unsure = Object.values(el.status).some(x => x === 'uncertain' || x === 'uncovered'); s = isD ? 'D' : el.cls === 'U' ? 'U' : el.line; if (el.raisedBy && !isD) s += ' ↑'; if (el.disagrees) s += ' ≠';
          cls = el.flag === 'refused' ? 'is-bad' : (el.cls === 'U' || unsure || el.disagrees) ? 'is-warn' : isD ? 'is-soft' : el.settled ? 'is-ok' : ''; }
        else if (el.line) s = el.line;
        n.textContent = s; n.className = 'ln-tag ' + cls; });
      labels.querySelectorAll('.ln-dim').forEach(n => n.classList.toggle('is-off', !v.counts.elements.listed));
      labels.querySelectorAll('.ln-cap').forEach(n => n.classList.toggle('is-off', !v.counts.rules.written));
    }
    function screen(view) { const G = geo; if (!opt.screen || !G || !PO) return; const shown = !!G.screen && view.counts.rules.written > 0; scv.hidden = !shown; if (!shown) { looks.hidden = true; return; }
      const o = NG.screenOpts(view, { hover: hover && hover.el, look: lookPick, phone: G.phone }); if (!reel) reel = PO.reel(scv, o); else reel.set(o); if (scap) scap.textContent = G.phone ? o.caption.split(' · ')[0] : o.caption; looks.hidden = !o.fin; }
    tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.dataset.k === tab) return; tab = b.dataset.k; tabs.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); layout(); });
    looks.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; lookPick = b.dataset.k; looks.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); if (v) screen(v); });
    scv.addEventListener('click', () => { if (!v) return; const page = NG.player.href('detail.html', '&m=' + v.ms.id); if (window.top !== window) window.top.postMessage({ ng_open: page }, '*'); else location.href = page; });
    function pick(x, y) { const G = geo; let best = null, bd = 13;
      rec.rules.forEach(r => { if (!v.rules[r.id]) return; const p = G.rule[r.id], d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = { rule: r.id, x: p[0], y: p[1] }; } });
      if (best) return best;
      if (!G.noRows) for (const e of rec.elements) { if (!v.elements[e.id].listed) continue; const yy = G.rowY[e.id]; if (Math.abs(y - yy) < G.pitch * .46 && x > G.xLabel - 8 && x < G.xTag + 50) return { el: e.id, x: G.xL0, y: yy }; }
      return null; }
    const WORD = { 1: 'on a card', 2: 'in the kernel', 3: 'cited by an expectation', 4: 'verified at the freeze' };
    const LV = { listed: 'listed', switched: 'has a switch', failing: 'its test fails', frozen: 'frozen', measuring: 'measured now', equivalent: 'equivalent: who wins does not change', effect: 'changes who wins', uncertain: 'uncertain at the largest run', void: 'voided by the kernel fix', uncovered: 'no strategy uses it', none: '' };
    function showCard(h) {
      if (!h) { card.hidden = true; return; } let html = '';
      if (h.rule) { const r = NG.RULE[h.rule], s = v.rules[h.rule], f = v.ruleFlag[h.rule], d = (NG.data.r1 && NG.data.r1.rules && NG.data.r1.rules[h.rule]) || {};
        html = '<b class="ng-hover-title">' + h.rule + '</b>' + (d.text ? '<p class="ng-hover-text ln-rule">' + NG.esc(d.text) + '</p>' : '') + '<p class="ng-hover-state">' + (f === 'issue' ? 'an open issue names it' : f === 'waived' ? 'waived, with a reason' : WORD[s]) + '</p><p class="ng-hover-text">' + r.category + (r.elements.length ? ' · read by ' + r.elements.join(', ') : ' · no element reads it') + '</p>'; }
      else { const e = NG.EL[h.el], el = v.elements[h.el];
        html = '<b class="ng-hover-title">' + e.id + ' · ' + e.name + '</b><p class="ng-hover-state">' + e.dimension + (el.cls ? ' · class ' + el.cls + (el.basis ? ' (' + el.basis + ')' : '') : '') + '</p><dl class="ng-hover-rows">'
          + e.levels.map((l, j) => '<div><dt>' + l.id + ' ' + NG.esc(l.name) + '</dt><dd>' + (l.id === e.reference ? 'the reference' : LV[el.levels[l.id]] || '') + (el.line === l.id ? ' · the line' : '') + '</dd></div>').join('') + '</dl>'
          + (el.raisedBy ? '<p class="ng-hover-text">raised after the ' + (el.raisedBy === 'combined' ? 'combined check' : 'adversary found a play') + '</p>' : ''); }
      card.innerHTML = html; card.hidden = false; const cw = Math.min(300, W - 24); card.style.width = cw + 'px';
      let x = h.x + 16, y = h.y + 14; if (x + cw > W - 8) x = Math.max(8, h.x - cw - 16); card.style.left = x + 'px'; card.style.top = '0px'; const ch = card.offsetHeight; if (y + ch > H - 8) y = Math.max(8, h.y - ch - 14); card.style.top = y + 'px';
    }
    cv.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); const h = pick(e.clientX - r.left, e.clientY - r.top); const key = h ? (h.rule || h.el) : ''; if (key !== (hover ? (hover.rule || hover.el) : '')) { hover = h; showCard(h); cv.style.cursor = h ? 'pointer' : ''; if (v) screen(v); } });
    cv.addEventListener('pointerleave', () => { hover = null; showCard(null); if (v) screen(v); });
    cv.addEventListener('click', () => { if (!hover) return; const page = NG.player.href('detail.html', '&m=' + (hover.rule ? 'r1' : (v.r5.plan ? 'r5' : v.usage ? 'r2' : 'r1'))); if (window.top !== window) window.top.postMessage({ ng_open: page }, '*'); else location.href = page; });
    function loop() { draw(); raf = requestAnimationFrame(loop); }
    new ResizeObserver(layout).observe(box);
    document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden && !calm) loop(); });
    if (!calm) loop();
    return { show(view) { v = view; if (!geo) layout(); tags(); screen(view); if (hover) showCard(hover); if (calm) draw(); }, emphasize(ids) { emph = ids ? new Set(ids) : null; if (calm) draw(); } };
  };
})();
