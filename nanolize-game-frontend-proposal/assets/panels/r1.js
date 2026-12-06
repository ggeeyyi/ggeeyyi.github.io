/* r1 · Research: the provenance weave. Three columns: where a rule comes from (class C: the sections of the design
   document and what it leaves open), the rules (one square each, by category, a gap where a new card file begins),
   the elements with their ladders (coarse → reference). Pointing at anything draws "settlement depends on" and lets
   the rest go faint; a click keeps it and opens its own text at the side. The picture is the same at every moment
   of the run: later milestones only change a square's state. */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h, esc = NG.esc, REC = NG.rec;
  /* the run's extras; a run that gives none still shows its rules, elements and what reads what */
  const D = Object.assign({ rules: {}, sections: [], questions: [], elements: {} }, NG.data.r1);
  const LATE = Object.assign({ commit: null, rules: [], question: null, element: null }, D.late);
  const ruleOf = id => D.rules[id] || { text: '', doc: [], conf: null, calc: false, assume: false }, elOf = id => D.elements[id] || { origin: 'not recorded', basis: 'not recorded' };
  const WORD = ['not written', 'written on a card', 'in the kernel', 'a test cites it (an expectation)', 'verified when the kernel was frozen'];
  const TAG = { DOC: 'from the design document, by its section', CALC: 'worked out by calculation', ASSUME: 'assumed by the lead: the source does not say', WEB: 'from a web page', VID: 'from a video', OBS: 'observed in the original', CODE: 'from the original’s code' };
  const NEEDS = 'This block reads records nanogame does not write yet. rules/index.jsonl, a line for each rule: id, card, category, tags, confidence, conflict, depends. '
    + 'boundary/elements.json at R1: id, name, dimension, origin, levels, reference, basis.';

  /* what does not change with the moment */
  const pad3 = n => 'R-' + String(n).padStart(3, '0');
  const cardOf = {}, cardT = {}, qsOf = {}, readers = {};
  REC.cards.forEach(c => { for (let k = +c.first.slice(2); k <= +c.last.slice(2); k++) cardOf[pad3(k)] = c.card; });
  NG.events('card').forEach(e => { cardT[e.card] = e.t; });
  D.questions.forEach(q => q.rules.forEach(r => (qsOf[r] = qsOf[r] || []).push(q)));
  REC.rules.forEach(r => r.elements.forEach(e => (readers[e] = readers[e] || []).push(r.id)));
  const fix = LATE.commit ? REC.events.find(e => e.type === 'commit' && e.subject.indexOf(LATE.commit) === 0) : null, fixT = fix ? fix.t : Infinity;
  /* is this id named in a line of the gate (as a word of its own, not inside another name)? */
  const idRe = {}, hasId = (w, id) => (idRe[id] = idRe[id] || new RegExp('(?:^|[^A-Za-z0-9-])' + id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![A-Za-z0-9])')).test(w);
  const secOf = ref => String(ref).split('.')[0];
  const refIndex = e => e.levels.findIndex(l => l.id === e.reference);
  let onResize = null;
  window.addEventListener('resize', () => { if (onResize) onResize(); });

  /* the weave at one moment */
  function model(v) {
    const fixed = v.t >= fixT, g = v.gates.r1, last = g[g.length - 1], open = !!last && !last.ok && !fixed;
    /* what the standing refusal names, in the gate's own lines: a rule by its id, or every rule of a card file a
       line names without naming a rule; an element by its id */
    const lines = open ? last.fails.map(f => f.what) : [], byCard = lines.filter(w => !REC.rules.some(r => hasId(w, r.id)));
    const named = id => lines.some(w => hasId(w, id)) || byCard.some(w => w.indexOf(cardOf[id]) >= 0);
    const m = { rules: {}, secs: {}, none: { assumed: [], untagged: [] }, qs: [], refused: false, cards: NG.events('card', undefined, v.t).length };
    D.sections.forEach(s => { m.secs[s.id] = { id: s.id, name: s.name, rules: [] }; });
    REC.rules.forEach(r => {
      const d = ruleOf(r.id), s = v.rules[r.id], late = LATE.rules.includes(r.id) && !fixed;
      const tags = late ? [] : d.doc.map(x => 'DOC §' + x).concat(d.calc ? ['CALC'] : [], d.assume ? ['ASSUME'] : []);
      const x = m.rules[r.id] = { id: r.id, s, flag: v.ruleFlag[r.id] || null, tags, only: s > 0 && !late && d.assume && !d.doc.length,
        untagged: s > 0 && late, refused: s > 0 && named(r.id), src: [] };
      if (!s) return;
      if (x.untagged) { m.none.untagged.push(r.id); x.src = ['none:untagged']; }
      else if (x.only) { m.none.assumed.push(r.id); x.src = ['none:assumed']; }
      else [...new Set(d.doc.map(secOf))].forEach(k => { if (!m.secs[k]) return; m.secs[k].rules.push(r.id); x.src.push('sec:' + k); });
    });
    m.refused = m.none.untagged.some(id => m.rules[id].refused);
    m.qs = D.questions.filter(q => q.rules.some(r => v.rules[r] > 0) && (q.id !== LATE.question || fixed));
    m.dup = LATE.element && lines.some(w => hasId(w, LATE.element)) ? LATE.element : null;
    return m;
  }
  const lookOf = r => 'p-r1-sqi ' + (!r.s ? 'is-s0' : r.flag === 'issue' ? 'is-issue' : r.flag === 'waived' ? 'is-waived' : 'is-s' + r.s) + (r.refused ? ' is-refused' : r.only ? ' is-only' : '');
  const KEY = [['s0', 'not written', r => !r.s], ['s1', 'on a card', r => r.s === 1 && !r.flag], ['s2', 'in the kernel', r => r.s === 2 && !r.flag],
    ['s3', 'a test cites it (expectation)', r => r.s === 3 && !r.flag], ['s4', 'verified when the kernel was frozen', r => r.s === 4 && !r.flag], ['issue', 'open issue', r => r.flag === 'issue'],
    ['waived', 'not tested, reason given (waived)', r => r.flag === 'waived'], ['only', 'only assumed', r => r.only], ['refused', 'no source tag', r => r.refused && r.untagged],
    ['named', 'named when the check said no (gate r1)', r => r.refused && !r.untagged]];
  const KEYLOOK = { only: 'is-only', refused: 'is-refused', named: 'is-refused' };
  const CONF = ['high', 'medium', 'low'].map(c => ['c-' + c, c + ' confidence', (r, d) => r.s > 0 && d.conf === c, c]);
  const meter = c => h('i.p-r1-conf.is-' + c, [h('i'), h('i'), h('i')]);

  /* what an item is tied to: the items to keep lit, and the links to draw (always from a rule's square) */
  function related(m, v, a) {
    const lit = new Set([a.k + ':' + a.id]), links = [];
    const left = (id, to) => { lit.add('rule:' + id); lit.add(to); links.push({ rule: id, to, side: 'L' }); };
    const right = (id, el) => { lit.add('rule:' + id); lit.add('el:' + el); links.push({ rule: id, to: 'el:' + el, side: 'R', dashed: !v.elements[el].listed }); };
    if (a.k === 'rule') { const r = m.rules[a.id]; r.src.forEach(k => left(a.id, k)); (qsOf[a.id] || []).forEach(q => lit.add('q:' + q.id)); NG.RULE[a.id].elements.forEach(e => right(a.id, e)); }
    else if (a.k === 'el') (readers[a.id] || []).forEach(id => { if (m.rules[id].s) right(id, a.id); });
    else if (a.k === 'sec') { m.secs[a.id].rules.forEach(id => left(id, 'sec:' + a.id)); m.qs.forEach(q => { if (q.sec === a.id) lit.add('q:' + q.id); }); }
    else if (a.k === 'q') { const q = D.questions.find(x => x.id === a.id); lit.add('sec:' + q.sec); q.rules.forEach(id => { if (m.rules[id].s) left(id, 'q:' + q.id); }); }
    else if (a.k === 'none') m.none[a.id].forEach(id => left(id, 'none:' + a.id));
    else if (a.k === 'key') { const k = KEY.concat(CONF).find(x => x[0] === a.id); REC.rules.forEach(r => { if (k[2](m.rules[r.id], ruleOf(r.id))) lit.add('rule:' + r.id); }); }
    return { lit, links };
  }
  const alive = (m, v, a) => a.k === 'rule' ? m.rules[a.id].s > 0 : a.k === 'el' ? v.elements[a.id].listed : a.k === 'q' ? m.qs.some(q => q.id === a.id)
    : a.k === 'none' ? m.none[a.id].length > 0 : a.k === 'sec';

  /* the side: the key with its counts, or the own text of what is pointed at or kept */
  const pair = (label, value) => [h('dt', label), h('dd', value)];
  const ruleRef = id => h('button.p-r1-b.p-r1-ref', { type: 'button', 'data-k': 'rule', 'data-id': id }, id);
  const elRef = id => h('button.p-r1-b.p-r1-ref', { type: 'button', 'data-k': 'el', 'data-id': id }, [h('b', id), ' ' + NG.EL[id].name]);
  const qRef = q => h('button.p-r1-b.p-r1-q', { type: 'button', 'data-k': 'q', 'data-id': q.id }, q.id);
  function boxHead(mark, id, extra, pinned) {
    return h('div.p-r1-box-h', [mark || '', h('span.p-r1-card-id', id), extra ? h('span.p-r1-card-x', extra) : '',
      pinned ? h('button.p-r1-b.p-r1-x', { type: 'button', 'data-close': '1', 'aria-label': 'Close', title: 'Close' }, '×') : '']);
  }
  function card(m, v, a, pinned) {
    const box = h('div.p-r1-box.is-card'), dl = h('dl.p-r1-dl');
    if (a.k === 'rule') {
      const r = m.rules[a.id], d = ruleOf(a.id), els = NG.RULE[a.id].elements, issues = Object.values(v.issues).filter(i => i.rule === a.id && i.open);
      box.append(boxHead(h('i', { class: lookOf(r) }), a.id, null, pinned), h('p.p-r1-card-t', d.text));
      dl.append(...pair('Card', cardOf[a.id] + ' · ' + NG.clock(cardT[cardOf[a.id]])));
      dl.append(...pair('Source', r.tags.length ? r.tags.map(t => h('span.p-r1-tag' + (t === 'ASSUME' ? '.is-assume' : ''), { title: TAG[t.split(' ')[0]] || null }, t)) : h('span.p-r1-bad', r.refused ? 'no source tag: the check said no (gate r1)' : 'no source tag')));
      const kinds = [...new Set(r.tags.map(t => t.split(' ')[0]))].filter(k => TAG[k]);      // the key of the tags, beside their first use
      if (kinds.length) dl.append(h('dd.p-r1-tagkey', kinds.map(k => k + ': ' + TAG[k]).join(' · ')));
      if (d.conf) dl.append(...pair('Confidence', [meter(d.conf), d.conf]));
      (qsOf[a.id] || []).filter(q => m.qs.includes(q)).forEach(q => dl.append(...pair('Open question', [qRef(q), ' ' + q.q + ' → ' + q.decision])));
      dl.append(...pair('Depends on the parts (elements)', els.length ? els.map(elRef) : 'none'));
      dl.append(...pair('State', [WORD[r.s], r.flag === 'waived' ? h('span.p-r1-warn', ' · not tested, reason given (waived)') : '', r.refused && !r.untagged ? h('span.p-r1-bad', ' · named when the check said no (gate r1)') : '',
        ...issues.map(i => h('span.p-r1-bad', ' · open issue ' + i.id + (i.title ? ': ' + i.title : '')))]));
    } else if (a.k === 'el') {
      const e = NG.EL[a.id], d = elOf(a.id), rs = (readers[a.id] || []).filter(id => m.rules[id].s), ref = refIndex(e);
      box.append(boxHead(null, a.id, e.dimension, pinned), h('p.p-r1-card-t', e.name));
      dl.append(...pair('Found from', d.origin));
      if (m.dup === a.id) dl.append(...pair('Rows', h('span.p-r1-bad', 'two in boundary/elements.md: the check said no (gate r1)')));
      dl.append(...pair('Levels, simplest first (its ladder)', h('ol.p-r1-ladder', e.levels.map((l, k) => h('li' + (k === ref ? '.is-ref' : ''), [h('i.p-r1-rung' + (k === ref ? '.is-ref' : ''), l.id), h('span', l.name)])))));
      dl.append(...pair('Full detail (the reference level) rests on', d.basis));
      dl.append(...pair('Read by ' + rs.length + (rs.length === 1 ? ' rule' : ' rules'), rs.length ? rs.map(ruleRef) : 'none on a card yet'));
    } else if (a.k === 'sec') {
      const s = m.secs[a.id], qs = m.qs.filter(q => q.sec === a.id);
      box.append(boxHead(null, '§' + s.id, 'design document', pinned), h('p.p-r1-card-t', s.name));
      dl.append(...pair('Cited by ' + s.rules.length + (s.rules.length === 1 ? ' rule' : ' rules'), s.rules.length ? s.rules.map(ruleRef) : 'none on a card yet'));
      qs.forEach(q => dl.append(...pair('Left open', [qRef(q), ' ' + q.q])));
    } else if (a.k === 'q') {
      const q = D.questions.find(x => x.id === a.id);
      box.append(boxHead(null, q.id, q.where, pinned), h('p.p-r1-card-t', q.q));
      dl.append(...pair('Decided by the lead', q.decision), ...pair('Reason', q.reason), ...pair('Rules it touches', q.rules.filter(id => m.rules[id].s).map(ruleRef)));
    } else {
      const ids = m.none[a.id], un = a.id === 'untagged';
      box.append(boxHead(h('i', { class: 'p-r1-sqi ' + (un ? (m.refused ? 'is-refused' : 'is-s1') : 'is-only') }), un ? 'No source tag' : 'Only assumed', null, pinned));
      box.append(h('p.p-r1-card-t', un ? cardOf[ids[0]] + ' carries no source tag.' : 'The document is silent; the lead decided.'));
      dl.append(...pair(ids.length + (ids.length === 1 ? ' rule' : ' rules'), ids.map(ruleRef)));
      if (!un) { const qs = m.qs.filter(q => q.rules.some(id => ids.includes(id))); if (qs.length) dl.append(...pair('Open questions', qs.map(qRef))); }
      else if (m.refused) dl.append(...pair('The check (gate r1)', h('span.p-r1-bad', 'said no')));
    }
    box.append(dl); return box;
  }
  function key(m, v) {
    const ul = h('ul.p-r1-key'), all = REC.rules.map(r => m.rules[r.id]);
    KEY.forEach(([id, word, test]) => { const n = all.filter(test).length; if (n) ul.append(h('li', { 'data-k': 'key', 'data-id': id }, [h('i', { class: 'p-r1-sqi ' + (KEYLOOK[id] || 'is-' + id) }), h('span', word), h('b', String(n))])); });
    const listed = REC.elements.filter(e => v.elements[e.id].listed), below = listed.reduce((s, e) => s + refIndex(e), 0), inferred = listed.filter(e => elOf(e.id).basis === 'inferred').length;
    const row = (mark, word, n) => ul.append(h('li', [mark, h('span', word), h('b', String(n))]));
    if (all.some(r => r.s)) { ul.append(h('li.p-r1-key-sep'));
      CONF.forEach(([id, word, test, c]) => { const n = all.filter(r => test(r, ruleOf(r.id))).length; if (n) ul.append(h('li', { 'data-k': 'key', 'data-id': id }, [meter(c), h('span', word), h('b', String(n))])); }); }
    if (m.qs.length || listed.length) ul.append(h('li.p-r1-key-sep'));
    if (m.qs.length) row(h('i.p-r1-q.is-mark', 'Q'), 'open question, decided', m.qs.length);
    if (listed.length) { const top = listed.reduce((a, e) => refIndex(e) > refIndex(a) ? e : a, listed[0]);      // the glyphs: the coarsest level's id, the finest reference's
      row(h('i.p-r1-rung', listed[0].levels[0].id), 'simpler level, to test', below); row(h('i.p-r1-rung.is-ref', top.reference), 'full detail (reference level)', listed.length); }
    if (inferred) row(h('i.p-r1-inf', '?'), 'full detail inferred, not stated', inferred);
    return h('div.p-r1-box', [h('div.p-r1-box-h', h('span.ng-label', 'Key')), ul, h('p.p-r1-hint', 'Point at anything to follow it · click to keep')]);
  }

  NG.panel('r1', {
    render(root, v, ctx) {
      const st = ctx.state, m = model(v), nodes = {};
      if (st.pin && !alive(m, v, st.pin)) st.pin = null;
      st.hover = null;
      root.innerHTML = '';
      root.append(h('div.ng-sub', [h('span.ng-label', 'Where each rule comes from · provenance'), h('span.ng-proposed', { title: NEEDS, tabindex: '0' }, 'needs a new record')]));
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'p-r1-links'); svg.setAttribute('aria-hidden', 'true');
      const head = (label, n, right) => h('div.p-r1-head', [h('span.ng-label', n ? [label + ' ', h('b', String(n))] : label), h('span', right)]);
      const reg = (key, node, on) => { nodes[key] = node; if (on) { const [k, id] = key.split(':'); node.setAttribute('data-k', k); node.setAttribute('data-id', id); } else node.setAttribute('tabindex', '-1'); return node; };
      const ticks = (n, cls) => h('span.p-r1-ticks' + (cls || ''), Array.from({ length: n }, () => h('i')));

      /* sources: the document's sections, each with the rules that cite it and what it leaves open */
      const colS = h('div.p-r1-col.p-r1-src', head('Document', null, m.qs.length ? m.qs.length + (m.qs.length === 1 ? ' open question' : ' open questions') : D.sections.length ? '§' + D.sections[0].id + '–§' + D.sections[D.sections.length - 1].id : ''));
      D.sections.forEach(s => {
        const x = m.secs[s.id], qs = m.qs.filter(q => q.sec === s.id);
        const line = reg('sec:' + s.id, h('button.p-r1-b.p-r1-sec-l' + (x.rules.length ? '' : '.is-empty'), { type: 'button' },
          [h('span.p-r1-sec-n', '§' + s.id), h('span.p-r1-sec-name', s.name), ticks(x.rules.length), h('span.p-r1-sec-c', String(x.rules.length || ''))]), true);
        colS.append(h('div.p-r1-sec', [line, qs.length ? h('div.p-r1-qs', qs.map(q => reg('q:' + q.id, qRef(q), true))) : '']));
      });
      const none = h('div.p-r1-nosrc');
      const noneRow = (id, word, look, cls) => { const n = m.none[id].length; if (!n) return;
        none.append(reg('none:' + id, h('button.p-r1-b.p-r1-sec-l', { type: 'button' }, [h('span.p-r1-sec-n', h('i', { class: 'p-r1-sqi ' + look })), h('span.p-r1-sec-name', word), ticks(n, cls), h('span.p-r1-sec-c', String(n))]), true)); };
      noneRow('assumed', 'only assumed', 'is-only', '.is-warn'); noneRow('untagged', 'no source tag', m.refused ? 'is-refused' : 'is-s1', m.refused ? '.is-bad' : '');
      if (none.firstChild) colS.append(none);

      /* rules: a square each */
      const colR = h('div.p-r1-col.p-r1-rules', head('Rules', v.counts.rules.written, m.cards ? m.cards + (m.cards === 1 ? ' card' : ' cards') : 'no card yet'));
      REC.categories.forEach(c => {
        const rs = REC.rules.filter(r => r.category === c), on = rs.filter(r => v.rules[r.id] > 0).length, row = h('div.p-r1-sqs');
        rs.forEach((r, k) => { const x = m.rules[r.id];
          row.append(reg('rule:' + r.id, h('button.p-r1-b.p-r1-sq' + (k && cardOf[r.id] !== cardOf[rs[k - 1].id] ? '.is-gap' : ''), { type: 'button', 'aria-label': r.id + ', ' + (x.s ? ruleOf(r.id).text : WORD[0]) }, h('i', { class: lookOf(x) })), x.s > 0)); });
        colR.append(h('div.p-r1-cat', [h('div.p-r1-cat-h', [h('span.ng-label', c), h('b', on === rs.length ? String(on) : on ? on + ' / ' + rs.length : '')]), row]));
      });

      /* elements: a ladder each, the reference at the right */
      const listed = REC.elements.filter(e => v.elements[e.id].listed).length;
      const colE = h('div.p-r1-col.p-r1-els', head('Parts · elements', listed, 'simplest → full detail'));
      REC.dimensions.forEach(dim => {
        const box = h('div.p-r1-dim', h('div.p-r1-dim-h.ng-label', dim));
        REC.elements.filter(e => e.dimension === dim).forEach(e => {
          const on = v.elements[e.id].listed, ref = refIndex(e);
          box.append(reg('el:' + e.id, h('button.p-r1-b.p-r1-el' + (on ? '' : '.is-none'), { type: 'button', 'aria-label': e.id + (on ? ', ' + e.name : ', not listed yet') }, [h('span.p-r1-el-id', e.id), h('span.p-r1-el-name', on ? e.name : ''),
            m.dup === e.id ? h('em.p-r1-dup', { title: 'two rows in boundary/elements.md' }, '×2') : h('span'),
            h('span.p-r1-rungs', on ? e.levels.slice(0, ref + 1).map((l, k) => h('i.p-r1-rung' + (k === ref ? '.is-ref' : ''), l.id)) : ''),
            h('i.p-r1-inf', on && elOf(e.id).basis === 'inferred' ? '?' : '')]), on));
        });
        colE.append(box);
      });

      const side = h('aside.p-r1-side'), weave = h('div.p-r1-weave', [svg, colS, colR, colE, side]);
      root.append(weave);

      let shown = null;
      function draw(links) {
        svg.textContent = '';
        if (!links.length) return;
        const W = weave.getBoundingClientRect(), cS = colS.getBoundingClientRect(), cR = colR.getBoundingClientRect(), cE = colE.getBoundingClientRect();
        if (cR.left < cS.right + 8) return;                    // the columns stand one under the other: lit and faint say it alone
        const X = x => Math.round(x - W.left) + 0.5, Y = y => Math.round(y - W.top) + 0.5; let out = '';
        links.forEach(l => {
          const sq = nodes['rule:' + l.rule], to = nodes[l.to]; if (!sq || !to) return;
          const a = sq.firstChild.getBoundingClientRect(), b = to.getBoundingClientRect();
          const x0 = X(a.left + a.width / 2), y0 = Y(a.bottom), yr = y0 + 3, ty = Y(b.top + b.height / 2);
          const x1 = l.side === 'R' ? X(cR.right) + 2 : X(cR.left) - 2, x2 = l.side === 'R' ? X(cE.left) - 10 : X(cS.right) + 10, k = (x2 - x1) / 2, end = l.to[0] === 'q' ? X(b.right) + 8 : x2;   // a question stands at the left of its line
          out += '<path' + (l.dashed ? ' stroke-dasharray="3 3"' : '') + ' d="M' + x0 + ' ' + y0 + 'V' + yr + 'H' + x1 + 'C' + (x1 + k) + ' ' + yr + ' ' + (x2 - k) + ' ' + ty + ' ' + x2 + ' ' + ty + (end !== x2 ? 'H' + end : '') + '"/>'
            + '<circle cx="' + end + '" cy="' + ty + '" r="2.2"/>';
        });
        svg.innerHTML = '<g>' + out + '</g>';
      }
      function apply() {
        const a = st.hover || st.pin, rel = a ? related(m, v, a) : null, key0 = a ? a.k + ':' + a.id : '', pin0 = st.pin ? st.pin.k + ':' + st.pin.id : '';
        weave.classList.toggle('is-focus', !!rel);
        for (const k in nodes) { const c = nodes[k].classList; c.toggle('is-lit', !!rel && rel.lit.has(k)); c.toggle('is-sel', k === key0); c.toggle('is-pin', k === pin0); }
        draw(rel ? rel.links : []);
        const what = st.hover && st.hover.k !== 'key' ? st.hover : st.pin, pinned = !!what && what === st.pin, want = what ? what.k + ':' + what.id + (pinned ? ':pin' : '') : 'key';
        if (want !== shown) { shown = want; side.innerHTML = ''; side.classList.toggle('is-pinned', pinned); side.append(what ? card(m, v, what, pinned) : key(m, v)); }
      }
      const pick = e => { const n = e.target.closest('[data-k]'); return n && weave.contains(n) ? { k: n.dataset.k, id: n.dataset.id, inSide: side.contains(n) } : null; };
      const same = (a, b) => (!a && !b) || (!!a && !!b && a.k === b.k && a.id === b.id);
      weave.onmouseover = e => {
        let a = pick(e); if (a && a.inSide && a.k !== 'key') a = null;        // a reference inside the open text is for clicking
        if (!a && (e.target.closest('.p-r1-sqs') || side.contains(e.target)) && st.hover && st.hover.k !== 'key') return;   // between two squares, or reading the text
        if (same(a, st.hover)) return; st.hover = a; apply();
      };
      weave.onmouseleave = () => { if (st.hover) { st.hover = null; apply(); } };
      weave.onfocusin = e => { const a = pick(e); if (a && !a.inSide && !same(a, st.hover)) { st.hover = a; apply(); } };
      weave.onfocusout = () => { if (st.hover) { st.hover = null; apply(); } };
      weave.onclick = e => {
        if (e.target.closest('[data-close]')) { st.pin = null; st.hover = null; apply(); return; }
        const a = pick(e); if (!a || a.k === 'key') return;
        st.pin = same(a, st.pin) && !a.inSide ? null : { k: a.k, id: a.id }; st.hover = null; apply();
      };
      onResize = () => { if (weave.isConnected) apply(); };
      apply();
    }
  });
})();
