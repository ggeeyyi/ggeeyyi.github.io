/* The rulebook: the game as written rules, which is all there is of it at R1. One card per rule card of the run, one
   line per rule: how far the rule has come (not written · written · in the kernel · tested · verified), its
   statement as the card holds it, the parts of the game that read it. Three sizes: full (to be read), compact (a row
   per card), mini (a picture for a tile). Nothing here knows a game: the cards, rules and parts are the recording's,
   the statements the run's extras (NG.data.r1.rules), the states the view's.
   NG.book(box, {compact, mini, plain}) → {show(view)}   build once, patch on every view; the box may have any size
     plain (with full): for a reader who knows nothing of the project. No codes (a rule's and a part's id show only in
            the line's detail), one mark a rule in three states (written · in the kernel · verified), every count
            a count of the rules that have come at least that far */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h, esc = NG.esc, rec = NG.rec;
  const PIPS = '<i class="bk-mark"><u></u><u></u><u></u><u></u></i>';
  /* how far a rule has come, as the legend says it and as a line's detail says it */
  const KEY = [['0', 'not written'], ['1', 'written'], ['2', 'in the kernel'], ['3', 'tested'], ['4', 'verified'], ['waived', 'not tested, reason given'], ['issue', 'open issue']];
  const WORDS = ['not written yet', 'written on a card · not in the kernel yet', 'in the kernel · no test cites it yet', 'in the kernel · a test cites it', 'verified when the kernel was frozen'];
  const FLAG = { waived: 'not tested, with a written reason', issue: 'an open issue names it' };
  const STAGE = [null, 'written', 'in the kernel', 'tested', 'verified'];
  const PLAIN = [['1', 'written'], ['2', 'in the kernel'], ['4', 'verified']];

  /* the cards and their rules as the recording lists them, found once; a rule on no card goes to a last one */
  let CARDS = null;
  const cards = () => { if (CARDS) return CARDS; const seen = {};
    CARDS = rec.cards.map(c => { const ids = []; let on = false; rec.rules.forEach(r => { if (r.id === c.first) on = true; if (on) { ids.push(r.id); seen[r.id] = 1; } if (r.id === c.last) on = false; });
      return { name: c.card.replace(/^.*\//, '').replace(/\.\w+$/, '').replace(/[-_]+/g, ' '), ids }; });
    const rest = rec.rules.filter(r => !seen[r.id]).map(r => r.id); if (rest.length) CARDS.push({ name: 'on no card', ids: rest }); return CARDS; };
  const stateOf = (v, id) => (v.rules && v.rules[id]) || 0, flagOf = (v, id) => (stateOf(v, id) && v.ruleFlag && v.ruleFlag[id]) || '';
  /* the stage the run's rules have reached: a card's count is said against it */
  const stageOf = (v, top) => { let m = 0; rec.rules.forEach(r => { m = Math.max(m, stateOf(v, r.id)); }); return Math.max(1, Math.min(top, m)); };
  const listed = (v, el) => !!(v.elements && v.elements[el] && v.elements[el].listed);

  /* ---- full: to be read ---- */
  function full(box, plain) {
    const D = (NG.data && NG.data.r1) || {}, TEXT = D.rules || {}, SEC = {}; (D.sections || []).forEach(s => { SEC[s.id] = s.name; });
    const key = h('ul.ng-key.bk-key'), cols = h('div.bk-cols'), scroll = h('div.bk-scroll', [cols]), tip = h('div.ng-tip.bk-tip', { hidden: '' });
    /* the parts of the game the rules are read by, as far as the run has listed them: the key to the chips at the lines' ends */
    const PART = {}, bar = h('div.bk-parts-bar', { 'data-scrolls': '', hidden: '' }, [h('span.ng-label', 'Parts that read rules')].concat(rec.elements.map(e => PART[e.id] = h('button.bk-pchip', { type: 'button', 'data-el': e.id, 'aria-pressed': 'false', hidden: '' }, [h('code', e.id), e.name]))));
    const root = h('div.bk.bk-full' + (plain ? '.bk-plain' : ''), [key, plain ? null : bar, scroll, tip]);
    const L = {}, C = cards().map(c => { const count = h('span.bk-count'), list = h('ol.bk-rules'), el = h('section.bk-card', [h('div.bk-card-h', [h('b.bk-name', c.name), count]), list]);
      c.ids.forEach(id => { const d = TEXT[id], say = d && d.text ? d.text : id, text = h('span.bk-text'), parts = h('span.bk-parts'), code = say === id || plain ? null : h('code.bk-id', id);
        const li = h('li.bk-rule', { 'data-id': id, tabindex: '0' }, [h('span.bk-m', { html: PIPS }), h('span.bk-say', [text, ' ', h('span.bk-tail', [parts, code])])]);
        /* a rule not written yet keeps its place: a line of the same length with nothing to read in it */
        L[id] = { id, li, text, parts, say, ghost: say.replace(/\S/g, 'n'), card: c.name, els: (NG.RULE[id] && NG.RULE[id].elements) || [], doc: d || {}, k: null }; list.append(li); });
      cols.append(el); return { ids: c.ids, el, count, k: null }; });
    box.append(root);
    let view = null, seq = null, open = null, over = null, keyK = '', held = null, barK = '';

    /* a line's detail: the whole statement, what it cites, how it stands, who reads it */
    const src = d => { const out = (d.doc || []).map(x => '§' + x + (SEC[String(x).split('.')[0]] ? ' ' + SEC[String(x).split('.')[0]] : '')); if (d.calc) out.push('calculated'); if (d.assume) out.push('an assumption'); return out; };
    function fill(id) { const l = L[id], s = stateOf(view, id), f = flagOf(view, id), from = src(l.doc), els = l.els.filter(e => listed(view, e));
      tip.innerHTML = '<b>' + esc(id) + ' · ' + esc(l.card) + '</b>' + (s && l.say !== id ? '<p class="bk-tip-say">' + esc(l.say) + '</p>' : '')
        + '<p class="bk-tip-row" data-s="' + s + '" data-f="' + f + '"><span class="ng-label">state</span>' + PIPS + '<span>' + WORDS[s] + (f ? ' · ' + FLAG[f] : '') + '</span></p>'
        + (s && from.length ? '<p class="bk-tip-row"><span class="ng-label">source</span><span>' + esc(from.join(' · ')) + '</span></p>' : '')
        + (s && els.length ? '<p class="bk-tip-row"><span class="ng-label">read by</span><span>' + els.map(e => esc(NG.EL[e] ? NG.EL[e].name : e)).join(' · ') + '</span></p>' : ''); }
    function place(id) { const r = L[id].li.getBoundingClientRect(), R = root.getBoundingClientRect(), S = scroll.getBoundingClientRect(); if (r.bottom < S.top || r.top > S.bottom) { tip.hidden = true; return; }
      tip.hidden = false; const tw = tip.offsetWidth, th = tip.offsetHeight + 6, under = Math.min(window.innerHeight, R.bottom) - r.bottom, above = r.top - Math.max(0, R.top), below = under >= th || under >= above;
      tip.style.left = Math.max(0, Math.min(R.width - tw, r.left - R.left + 28)) + 'px'; tip.style.top = (below ? r.bottom - R.top + 6 : r.top - R.top - th) + 'px'; }
    const tipFor = id => { if (!id || !view) { tip.hidden = true; return; } fill(id); place(id); };
    const pin = id => { if (open) L[open].li.classList.remove('is-open'); open = id; if (id) L[id].li.classList.add('is-open'); tipFor(id || over); };
    /* light the lines a legend entry or a part stands for; the rest go faint. A part clicked in the bar stays lit */
    const lit = pred => { root.classList.toggle('has-lit', !!pred); for (const id in L) L[id].li.classList.toggle('is-lit', !!pred && pred(L[id])); };
    const reads = el => l => l.els.includes(el) && stateOf(view, l.id) > 0, part = el => lit(el ? reads(el) : held ? reads(held) : null);
    scroll.addEventListener('pointerover', e => { const li = e.target.closest('.bk-rule'), chip = e.target.closest('.bk-part'); over = li ? li.dataset.id : null; if (!open) tipFor(over); part(chip ? chip.dataset.el : null); });
    scroll.addEventListener('pointerleave', () => { over = null; if (!open) tip.hidden = true; part(null); });
    scroll.addEventListener('click', e => { const li = e.target.closest('.bk-rule'); pin(li && li.dataset.id !== open ? li.dataset.id : null); });
    scroll.addEventListener('keydown', e => { const li = e.target.closest('.bk-rule'); if (e.key === 'Escape') pin(null); else if (li && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pin(li.dataset.id !== open ? li.dataset.id : null); } });
    /* more below than the box shows: the last lines fade */
    const more = () => scroll.classList.toggle('is-more', scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight > 6);
    scroll.addEventListener('scroll', () => { if (open) place(open); else tip.hidden = true; more(); }, { passive: true });
    new ResizeObserver(more).observe(scroll);
    key.addEventListener('pointerover', e => { const k = e.target.closest('[data-k]'); if (!k) { part(null); return; }
      if (plain && k.dataset.k.length === 1) lit(l => stateOf(view, l.id) >= +k.dataset.k); else lit(l => (flagOf(view, l.id) || String(stateOf(view, l.id))) === k.dataset.k); });
    key.addEventListener('pointerleave', () => part(null));
    bar.addEventListener('pointerover', e => { const b = e.target.closest('.bk-pchip'); part(b ? b.dataset.el : null); });
    bar.addEventListener('pointerleave', () => part(null));
    bar.addEventListener('click', e => { const b = e.target.closest('.bk-pchip'); if (!b) return; held = held === b.dataset.el ? null : b.dataset.el; for (const id in PART) PART[id].setAttribute('aria-pressed', String(id === held)); part(null); });

    return { el: root, show(v) { view = v; if (v.seq !== undefined && v.seq === seq) return; seq = v.seq;
      /* plain: a test that cites a rule is not said apart from the kernel playing by it; counts are of the rules that came at least so far */
      const n = {}, top = stageOf(v, 4), stage = plain && top === 3 ? 2 : top; KEY.forEach(k => { n[k[0]] = 0; }); const atLeast = [0, 0, 0, 0, 0];
      C.forEach(c => { let w = 0, far = 0; c.ids.forEach(id => { const l = L[id], s = stateOf(v, id), f = flagOf(v, id), els = s && !plain ? l.els.filter(e => listed(v, e)) : [], k = s + '|' + f + '|' + els.join(',');
          n[f || s]++; for (let a = 1; a <= s; a++) atLeast[a]++; if (s) w++; if (s >= stage) far++; if (k === l.k) return; l.k = k; l.li.dataset.s = s; l.li.dataset.f = f; l.text.textContent = s ? l.say : l.ghost;
          l.parts.innerHTML = els.map(e => '<i class="bk-part" data-el="' + esc(e) + '" title="' + esc(NG.EL[e] ? NG.EL[e].name : e) + '">' + esc(e) + '</i>').join(''); });
        const k = w + '|' + far + '|' + stage; if (k === c.k) return; c.k = k; c.el.classList.toggle('is-empty', !w); c.count.textContent = far + ' / ' + c.ids.length + ' ' + STAGE[stage]; });
      const kk = JSON.stringify(n); if (kk !== keyK) { keyK = kk; const flags = KEY.filter(k => k[0].length > 1 && n[k[0]]).map(k => '<li class="bk-k" data-k="' + k[0] + '" data-s="2" data-f="' + k[0] + '">' + PIPS + k[1] + ' <b>' + n[k[0]] + '</b></li>').join('');
        key.innerHTML = '<li class="bk-total">' + rec.rules.length + ' rules on ' + rec.cards.length + ' cards</li>'
        + (plain ? PLAIN.map(k => '<li class="bk-k' + (atLeast[+k[0]] ? '' : ' is-zero') + '" data-k="' + k[0] + '" data-s="' + k[0] + '" data-f="">' + PIPS + k[1] + ' <b>' + atLeast[+k[0]] + '</b></li>').join('') + flags
          : KEY.filter(k => n[k[0]] || k[0].length === 1).map(k => '<li class="bk-k' + (n[k[0]] ? '' : ' is-zero') + '" data-k="' + k[0] + '" data-s="' + (k[0].length === 1 ? k[0] : 2) + '" data-f="' + (k[0].length === 1 ? '' : k[0]) + '">' + PIPS + k[1] + ' <b>' + n[k[0]] + '</b></li>').join('')); }
      const bk = rec.elements.map(e => listed(v, e.id) ? 1 : 0).join(''); if (bk !== barK) { barK = bk; rec.elements.forEach(e => { PART[e.id].hidden = !listed(v, e.id); }); bar.hidden = bk.indexOf('1') < 0; if (held && !listed(v, held)) { held = null; part(null); } }
      if (open || over) tipFor(open || over); more(); } };
  }

  /* ---- compact: a row per card, a bar in three tones (written · in the kernel · verified), one cell a rule ---- */
  function compact(box) {
    const total = h('span.bk-total'), rows = h('ol.bk-crows'), root = h('div.bk.bk-compact', [h('div.bk-chead', [h('span.ng-label', 'Rulebook'), total]),
      h('ul.ng-key.bk-key', { html: PLAIN.map(k => '<li><i class="bk-cell" data-s="' + k[0] + '"></i>' + k[1] + '</li>').join('') }), rows]);
    const C = cards().map(c => { const n = h('span.bk-count'), cells = c.ids.map(() => h('i.bk-cell')), el = h('li.bk-crow', [h('b.bk-name', c.name), n, h('span.bk-cbar', cells)]); rows.append(el); return { ids: c.ids, name: c.name, el, n, cells, k: null }; });
    box.append(root); let seq = null;
    /* a box too low for two-line rows: the name, the bar and the count on one line */
    new ResizeObserver(() => { if (rows.clientHeight) root.classList.toggle('is-tight', rows.clientHeight < C.length * 38); }).observe(root);
    return { el: root, show(v) { if (v.seq !== undefined && v.seq === seq) return; seq = v.seq; const top = stageOf(v, 4), stage = top === 3 ? 2 : top; let all = 0;
      C.forEach(c => { let far = 0, w = 0, e = 0, ok = 0; const ks = c.ids.map(id => { const s = stateOf(v, id); if (s >= stage) far++; if (s) w++; if (s >= 2) e++; if (s >= 4) ok++; return (s === 3 ? 2 : s) + flagOf(v, id); }); all += far;
        const k = ks.join(',') + '|' + stage; if (k === c.k) return; c.k = k; c.cells.forEach((x, i) => { x.dataset.s = ks[i].charAt(0); x.dataset.f = ks[i].slice(1); });
        c.n.textContent = far + ' / ' + c.ids.length; c.el.classList.toggle('is-empty', !w); c.el.title = c.name + ': ' + w + ' of ' + c.ids.length + ' written · ' + e + ' in the kernel · ' + ok + ' verified'; });
      total.textContent = all + ' / ' + rec.rules.length + ' ' + STAGE[stage]; } };
  }

  /* ---- mini: the cards as blocks of short lines, no words ---- */
  let INK = null; const inks = () => { if (INK) return INK; const cs = getComputedStyle(document.documentElement), v = (n, d) => cs.getPropertyValue(n).trim() || d;
    return INK = { s: [v('--gray-a4', '#222'), v('--gray-9', '#6B6E72'), v('--gray-12', '#ECEEF0'), v('--green-8', '#4C7614'), v('--ok', '#76B900')], waived: v('--warn', '#FDD506'), issue: v('--bad', '#E6364E'),
      card: v('--gray-a2', '#111'), line: v('--line', '#222'), head: v('--ink-2', '#B1B4B8'), dim: v('--gray-7', '#414448') }; };
  const rnd = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
  function mini(box) {
    const cv = h('canvas.bk-cv'), root = h('div.bk.bk-mini', [cv]); box.append(root); let view = null, drawn = '';
    function draw(force) { const W = root.clientWidth, H = root.clientHeight; if (!W || !H || !view) return; const cs = cards(), ks = rec.rules.map(r => stateOf(view, r.id) + flagOf(view, r.id)).join(','), k = W + 'x' + H + '|' + ks; if (!force && k === drawn) return; drawn = k;
      const c = inks(), dpr = Math.min(2, window.devicePixelRatio || 1), pad = Math.max(4, Math.min(12, W * .03)), gx = Math.max(4, Math.min(10, W * .025)), HEAD = 2.2, GAP = 1.5, units = cs.map(x => x.ids.length + HEAD), sum = units.reduce((a, b) => a + b, 0);
      /* as many columns as make the lines thickest: cards in their order, a column broken where it is full */
      let best = null; for (let K = 1; K <= Math.min(cs.length, 8); K++) { const cw = (W - 2 * pad - (K - 1) * gx) / K; if (K > 1 && cw < 30) break; const colsK = [[]], hs = [0]; let u = 0;
        cs.forEach((x, i) => { if (colsK[colsK.length - 1].length && colsK.length < K && u + units[i] / 2 > sum / K) { colsK.push([]); hs.push(0); u = 0; } colsK[colsK.length - 1].push(i); u += units[i]; hs[hs.length - 1] = u + GAP * (colsK[colsK.length - 1].length - 1); });
        const p = Math.min(8, (H - 2 * pad) / Math.max.apply(null, hs)); if (!best || p > best.p + .15) best = { p, cw, cols: colsK, hgt: Math.max.apply(null, hs) }; }
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      const p = best.p, th = Math.max(1.5, Math.min(3.5, p * .5)), y0 = pad + (H - 2 * pad - best.hgt * p) / 2, x0 = pad + (W - 2 * pad - (best.cols.length * best.cw + (best.cols.length - 1) * gx)) / 2, inset = Math.max(3, best.cw * .08); let ri = 0; const first = cs.map(x => { const at = ri; ri += x.ids.length; return at; });
      best.cols.forEach((col, ci) => { let y = y0; const x = x0 + ci * (best.cw + gx); col.forEach(i => { const ids = cs[i].ids, hh = units[i] * p, any = ids.some(id => stateOf(view, id));
          g.beginPath(); if (g.roundRect) g.roundRect(x + .5, y + .5, best.cw - 1, hh - 1, Math.min(5, p)); else g.rect(x + .5, y + .5, best.cw - 1, hh - 1); g.fillStyle = c.card; g.fill(); g.strokeStyle = c.line; g.lineWidth = 1; if (!any) g.setLineDash([2, 2]); g.stroke(); g.setLineDash([]);
          g.fillStyle = any ? c.head : c.dim; g.fillRect(x + inset, y + p * .75, (best.cw - 2 * inset) * .42, Math.max(2, th));
          ids.forEach((id, j) => { const s = stateOf(view, id), f = flagOf(view, id); g.fillStyle = f ? c[f] : c.s[s]; g.fillRect(x + inset, y + (HEAD + j) * p + (p - th) / 2 - p * .15, (best.cw - 2 * inset) * (.5 + .5 * rnd(first[i] + j)), th); });
          y += (units[i] + GAP) * p; }); }); }
    new ResizeObserver(() => draw(false)).observe(root);
    return { el: root, show(v) { view = v; draw(false); } };
  }

  NG.book = function (box, o) { o = o || {}; return o.mini ? mini(box) : o.compact ? compact(box) : full(box, !!o.plain); };
})();
