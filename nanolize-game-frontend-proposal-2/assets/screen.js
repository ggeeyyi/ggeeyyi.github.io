/* What stands in the place of the game's picture at a moment of the run, for any game. The game becomes more
   concrete milestone by milestone, and each form is something the run really has by then:
     R1  words    its rule cards (text is all there is)
     R2  events   what its kernel says happens (a trace the kernel wrote: the score of a match)
     R3… picture  its own page, played at the levels the kernel runs at now
   and where the run has not given the piece, a line that says what is missing. Nothing here knows a game. */
(function () {
  'use strict';
  const NG = window.NG, RUN = window.NG_RUN, rec = NG.rec, h = NG.h, cache = {};
  NG.trace = file => cache[file] || (cache[file] = fetch(RUN.base + file).then(r => r.json()));
  NG.traceAt = t => { let k = RUN.traces[0]; RUN.traces.forEach(x => { if (x.t <= t) k = x; }); return k; };
  NG.screenOpts = function (view, p) { p = p || {}; const c = view.counts;
    if (!c.rules.written) return { kind: 'none', caption: '' };
    if (!c.rules.kernel) return { kind: 'words', caption: 'the game in words · nothing runs yet', cards: rec.cards.map(k => { const ids = []; let on = false; rec.rules.forEach(r => { if (r.id === k.first) on = true; if (on) ids.push(r.id); if (r.id === k.last) on = false; });
      return { name: k.card.replace(/^.*\//, '').replace(/\.\w+$/, ''), n: ids.length, written: ids.filter(id => view.rules[id]).length }; }) };
    if (!view.build) { if (!NG.has('traces')) return { kind: 'lack', caption: 'the kernel runs · no page yet', text: 'The kernel runs, but there is no page yet. If the kernel wrote down what happens in a match (one line per event), its score would stand here.' };
      const k = NG.traceAt(view.t); return { kind: 'trace', file: k.file, caption: 'what the kernel says happens · ' + k.says }; }
    if (!NG.has('page')) return { kind: 'lack', caption: 'the page', text: 'The run has its page, but the page cannot be told what to play (a seed, levels, a number of steps).' };
    const levels = {}, marks = {}; let low = 0;
    rec.elements.forEach(e => { const el = view.elements[e.id], ref = e.levels.length - 1, k = el.lineIndex === null || el.lineIndex === undefined ? ref : el.lineIndex; levels[e.id] = k; if (k < ref) low++; if (!view.r5.plan) return;
      const unsure = el.basis === 'conservative' || el.basis === 'uncovered' || Object.values(el.status).some(x => x === 'uncertain' || x === 'uncovered');
      const t = el.flag === 'refused' ? 'bad' : el.measuring ? 'info' : unsure && el.settled ? 'warn' : k < ref ? (k === 0 && el.cls === 'D' ? 'haze' : 'ok') : el.raisedBy ? 'ink' : null; if (t) marks[e.id] = t; });
    if (p.hover) marks[p.hover] = 'info';
    const fin = !!(view.done || (view.build && view.build.levels === 'boundary')), open = Object.values(view.issues || {}).filter(i => i.open).length;
    return { kind: 'page', levels, marks, fin, caption: fin ? 'delivered · the page at the boundary levels' : view.r5.plan ? 'the page · at the levels the kernel runs at now' : 'the page · reference levels' + (view.freeze ? ' · frozen ' + String(view.freeze.hash).slice(0, 7) : '') + (open ? ' · ' + open + ' open issue' + (open > 1 ? 's' : '') : '') }; };

  /* the frame of one milestone for the making-of strip: what stood for the game when that milestone ended (or
     stands now, for the one at work); null while the milestone is not reached or has nothing of the game */
  const ended = {};
  NG.frameOpts = function (view, id) { const st = view.msState[id]; if (st === 'pending' || id === 's01' || id === 'r0') return null;
    const t1 = view.msSpan[id] && view.msSpan[id].t1; let at = view; if (st === 'done' && t1) at = ended[id] && ended[id].t === t1 ? ended[id].v : (ended[id] = { t: t1, v: NG.fold(t1 - 1) }).v;
    return NG.screenOpts(at, { phone: true }); };

  /* the slot. small: a tile of the making-of strip */
  NG.mountScreen = function (box, small) { let kind = null, fr = null, grp = null, sc = null, words = null, key = '', paused = false, seed = RUN.match.seed;
    return { show(o) {
        if (o.kind !== kind) { box.innerHTML = ''; kind = o.kind; fr = grp = sc = words = null; key = '';
          if (kind === 'words') { words = h('div.sw' + (small ? '.is-small' : '')); box.append(words); }
          else if (kind === 'trace') { const b = h('div.sw-trace' + (small ? '.is-small' : '')); box.append(b); sc = NG.score(b, small); }
          else if (kind === 'page') { fr = NG.host.frame(box, { levels: o.levels, marks: o.marks, seed }); grp = NG.host.group([fr], { hold: 2200, next: () => { seed = seed % (RUN.match.seeds || 1) + 1; fr.set({ seed }); } }); grp.paused = paused; }
          else if (kind === 'lack') box.append(NG.gv.lack(o.text, null)); }
        const k = JSON.stringify(o); if (k === key) return; key = k;
        if (kind === 'words') words.innerHTML = o.cards.map(c => '<span class="sw-card' + (c.written === c.n ? ' is-done' : c.written ? ' is-part' : '') + '"><b>' + NG.esc(c.name) + '</b><i>' + c.written + ' / ' + c.n + '</i>' + '<u style="--f:' + (c.written / c.n) + '"></u></span>').join('');
        else if (kind === 'trace') { const file = o.file; NG.trace(file).then(t => { if (kind === 'trace' && sc && key === k) sc.set([t], {}); }); }
        else if (kind === 'page') fr.set({ levels: o.levels, marks: o.marks }, true); },
      pause(b) { paused = b; if (grp) grp.paused = b; } }; };
})();
