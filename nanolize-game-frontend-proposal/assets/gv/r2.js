/* r2 on screen: the kernel comes alive. The reference match in the kernel's own picture (shapes, ids, numbers; the
   rule groups that are in already run), each rule card as one small situation the kernel can play once the card's
   rules are in, and every level of every element as a switch that can be thrown. */
(function () {
  'use strict';
  const NG = window.NG, PO = window.PO, h = NG.h, gv = NG.gv, rec = NG.rec;
  const GROUPS = ['economy', 'combat', 'movement', 'vision', 'abilities', 'win condition'];
  const CARDS = rec.cards.map(c => { const rules = []; let on = false; rec.rules.forEach(r => { if (r.id === c.first) on = true; if (on) rules.push(r.id); if (r.id === c.last) on = false; }); return { id: c.card, name: c.card.replace('rules/', '').replace('.md', ''), rules, scene: PO.CARD_SCENE[c.card] }; });
  const inK = (v, ids) => ids.filter(id => v.rules[id] >= 2).length;
  function matchOpts(v) { const o = NG.frameOpts(v, 'r2') || NG.screenOpts(v); return Object.assign(o, { look: 'kernel', at: 600, seed: 3, next: true, seeds: 6, hud: false, pins: null, stamp: null, ghost: false, tint: {}, view: null }); }

  NG.gameView('r2', { render(root, v, ctx) { const st = ctx.state;
    if (ctx.first) { st.match = gv.fig(matchOpts(v), ''); st.key = ''; st.groups = h('ul.gv-r2-groups'); st.cards = h('ul.gv-r2-cards'); st.cardBox = h('div.gv-r2-cardfig'); st.els = h('div.gv-r2-els'); st.stripBox = h('div.gv-r2-strip');
      root.append(h('div.ng-sub', [h('span.ng-label', 'On screen · the kernel comes alive')]),
        h('div.gv-r2-top', [h('div', [st.match.el, st.groups]), h('div', [h('div.ng-sub', [h('span.ng-label', 'One card, one situation')]), h('div.gv-r2-bench', [st.cards, st.cardBox])])]),
        h('div.ng-sub', [h('span.ng-label', 'Every level has a switch')]), st.els, st.stripBox);
      st.cards.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.card = b.dataset.id; ctx.redraw(); } });
      st.els.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.el = b.dataset.id; ctx.redraw(); } }); }
    /* the match */
    const o = matchOpts(v), key = JSON.stringify(o); if (key !== st.key) { st.key = key; st.match.reel.set(o); st.match.cap.textContent = o.caption; }
    st.groups.innerHTML = GROUPS.map(g => { const ids = rec.rules.filter(r => r.category === g).map(r => r.id), n = inK(v, ids), s = n === ids.length ? 'done' : n ? 'active' : 'pending'; return '<li class="ng-pill s-' + s + '">' + g + ' <b>' + n + ' / ' + ids.length + '</b></li>'; }).join('');
    /* the bench */
    const ready = c => c.rules.length && inK(v, c.rules) === c.rules.length, auto = CARDS.filter(c => ready(c) && c.scene).pop() || CARDS[0], pick = CARDS.find(c => c.id === st.card) || auto;
    st.cards.innerHTML = CARDS.map(c => { const n = inK(v, c.rules), s = n === c.rules.length ? 'done' : n ? 'active' : 'pending'; return '<li><button type="button" data-id="' + c.id + '" aria-pressed="' + (c === pick) + '"><i class="ng-sq s-' + s + '"></i><span>' + c.name + '</span><b>' + n + ' / ' + c.rules.length + '</b></button></li>'; }).join('');
    const ck = pick.id + '|' + ready(pick); if (ck !== st.ck) { st.ck = ck; st.cardBox.innerHTML = '';
      if (!pick.scene) st.cardBox.append(h('p.ng-stage-empty', 'No situation for this card: its rules decide a time-out.'));
      else if (!ready(pick)) st.cardBox.append(h('p.ng-stage-empty', 'Not all of this card’s rules are in the kernel yet.'));
      else { const sc = PO.SCENES[pick.scene]; st.cardBox.append(gv.fig({ scene: pick.scene, look: 'kernel', speed: 30, readout: false, hold: 1500 }, sc.line + ' → ' + gv.outcome(pick.scene).text).el); } }
    /* the switches */
    const worst = id => { const e = v.elements[id], ls = Object.values(e.levels); return !e.listed ? 'pending' : ls.includes('failing') ? 'failed' : ls.includes('listed') ? 'pending' : 'done'; };
    const failing = rec.elements.find(e => worst(e.id) === 'failed'), el = st.el || (failing ? failing.id : 'E07');
    st.els.innerHTML = rec.elements.map(e => '<button type="button" class="ng-chip gv-r2-el" data-id="' + e.id + '" aria-pressed="' + (e.id === el) + '"><i class="ng-sq s-' + worst(e.id) + '"></i>' + e.id + ' <span>' + e.name + '</span></button>').join('');
    if (el !== st.elShown) { st.elShown = el; st.stripBox.innerHTML = ''; st.strip = gv.strip(el, { look: 'kernel' });
      if (st.strip) st.stripBox.append(h('p.gv-r2-line', st.strip.scene.line), st.strip.el); else st.stripBox.append(h('p.ng-stage-empty', NG.EL[el].name + ' has no situation of its own: its two levels count the same timer in whole seconds or in ticks.')); }
    if (st.strip) st.strip.cells.forEach(c => { const s = v.elements[el].levels[c.id], ref = c.l === PO.REF[el]; c.foot.innerHTML = ref ? '' : s === 'listed' || s === 'none' ? '<span class="ng-pill s-pending">no switch yet</span>' : s === 'failing' ? '<span class="ng-pill s-failed">its test fails</span>' : '<span class="ng-pill s-done">switch tested</span>'; });
  } });
})();
