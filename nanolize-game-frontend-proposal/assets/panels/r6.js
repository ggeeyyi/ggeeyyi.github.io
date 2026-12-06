/* R6 · Deliver. The three numbers of the simple page (run simpler · left to the renderer · at full detail), with the
   harness's classes beside them; the split: left what the kernel keeps at the level in use (the boundary) and how it
   reaches the screen, right what the renderer (diffusion) is given to draw; under it what the retrospective counts
   and what stands where. */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h;
  const D = NG.data.r6 || { vis: {}, visTitle: {}, late: {}, elements: {}, files: {}, proposed: '' };
  const idx = (def, lv) => def.levels.findIndex(l => l.id === lv);
  const CLS = { K: 'K: stays in the kernel', D: 'D: left to the renderer (diffusion)', U: 'U: could not be tested (uncovered), kept at full detail' };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  const committed = (v, word) => NG.events('commit', -1, v.t).some(c => c.subject.indexOf(word) >= 0);
  const refusal = (v, word) => v.gates.r6.find(a => !a.ok && a.fails.some(f => f.what.indexOf(word) >= 0)) || null;
  /* the texts of an element the r6 gate found missing: absent until the fix that follows the refusal */
  function missing(v, id) {
    const late = D.late[id]; if (!late) return null;
    const ref = refusal(v, 'element ' + id + ' lacks');
    const fixed = v.gates.r6.some(a => a.ok) || (!!ref && !!v.lastCommit && v.lastCommit.t > ref.t);
    return fixed ? null : { fields: late, refused: !!ref };
  }

  /* the simple page's three numbers (counted the same way: NG.split), each with the harness's class beside it */
  function summary(v) {
    const s = NG.split(v), c = v.counts.classes, said = !!v.r5.declared;
    const fig = (n, cls, name, sub) => h('div.p-r6-fig' + cls, [h('b', String(n)), h('span', [h('strong', name), h('i', sub)])]);
    const why = [s.need ? s.need + ' need it' : '', s.safe ? s.safe + ' to be safe (conservative)' : '', s.untested ? s.untested + ' could not be tested (class U, uncovered)' : ''].filter(Boolean).join(' · ');
    return h('div.p-r6-sum', [
      fig(s.simp, '.is-k', 'run simpler', 'in the kernel, below full detail: ' + NG.what() + ' unchanged'),
      fig(s.rend, '.is-d', 'left to the renderer', 'even the simplest level changes nothing' + (said ? ' · class D, diffusion' : '')),
      fig(s.full, '', 'stay at full detail', why || 'the reference level'),
      said ? h('p.p-r6-classes', { title: 'the classes the run’s own table (boundary.json) gives' }, 'The harness’s classes: K ' + c.K + ' in the kernel · D ' + c.D + ' to diffusion · U ' + c.U + ' uncovered') : null]);
  }

  function split(v) {
    const box = h('div.p-r6-split');
    box.append(h('div.p-r6-row.is-title', [h('div.p-r6-side', [h('b', 'Kernel'), h('span', 'every part at its level in use (the boundary): what decides ' + NG.what())]), h('i.p-r6-cut'),
      h('div.p-r6-side.is-dif', [h('b', 'Renderer'), h('span', 'what it is given to draw (the harness: diffusion)')])]));
    box.append(h('div.p-r6-row.is-head', [h('span.ng-label.p-r6-el', 'part · element'), h('span.ng-label.p-r6-level', 'level in use'), h('span.ng-label.p-r6-vis', 'on screen'),
      h('span.ng-label.p-r6-wb', 'the plain picture draws'), h('i.p-r6-cut'), h('span.ng-label.p-r6-dif', 'the renderer fills in')]));
    NG.rec.elements.forEach(def => {
      const id = def.id, el = v.elements[id], t = D.elements[id] || {}, k = el.lineIndex === null || el.lineIndex === undefined ? idx(def, el.ref) : el.lineIndex, ref = idx(def, el.ref), lvl = def.levels[k];
      const ring = el.basis === 'conservative' || el.basis === 'uncovered', miss = missing(v, id), isD = el.cls === 'D';
      const head = [h('span.p-r6-cls' + (ring ? '.is-ring' : isD ? '.is-d' : ''), { title: CLS[el.cls] || '' }, el.cls || '·'), h('span.p-r6-id', id), h('span.p-r6-name', def.name)];
      const lost = what => h('span.p-r6-miss' + (miss.refused ? '.is-refused' : ''), miss.refused ? [h('i.ng-diamond.s-failed'), what + ' missing: named when the check said no'] : what + ' not written yet');
      const row = h('div.p-r6-row' + (ring ? '.is-ring' : '') + (isD ? '.is-d' : ''), { 'data-el': id });
      const dif = h('div.p-r6-dif');
      if (isD) {
        row.append(h('div.p-r6-none', { title: 'the kernel does not need it: even its simplest level leaves ' + NG.what() + ' unchanged' }));
        dif.append(h('div.p-r6-el', head));
      } else {
        const dots = h('span.p-r6-dots', def.levels.map((l, i) => h('i' + (i === k ? '.is-at' : i < k ? '.is-coarse' : '.is-fine'), { title: l.id + ' ' + l.name })));
        const level = h('div.p-r6-level', [dots, h('span.p-r6-lv', [h('i', lvl.id), lvl.name])]);
        if (k < ref) level.append(h('em', 'simpler than full detail: ' + def.levels[ref].name));
        row.append(h('div.p-r6-el', head), level,
          h('div.p-r6-vis', { title: D.visTitle[el.vis] || '' }, el.vis ? [h('b', el.vis), D.vis[el.vis] || ''] : '–'),
          h('div.p-r6-wb', [h('span.ng-label.p-r6-k', 'the plain picture draws'), miss ? lost('the plain picture’s text') : (t.whitebox || '')]));
        if (ring) row.append(h('div.p-r6-note', [h('b', el.basis === 'uncovered' ? 'could not be tested (uncovered)' : 'kept to be safe (' + el.basis + ')'), ' · ' + (el.basis === 'uncovered' ? 'would be tested by ' : 'would be settled by ') + (t.play || '')]));
      }
      dif.append(h('span.ng-label.p-r6-k', 'the renderer fills in'));
      dif.append(miss ? lost(isD ? miss.fields.join(', ') : 'the renderer’s text') : h('q', t.diffusion || ''));
      if (isD) dif.append(h('p.p-r6-kept', miss ? 'the kernel keeps only: ' + lvl.name : 'the kernel keeps only: ' + lvl.name + ' · the plain picture draws ' + (t.whitebox || '')));
      row.append(h('i.p-r6-cut'), dif);
      box.append(row);
    });
    return box;
  }

  function retro(v) {
    const c = v.counts, by = {}; v.sessions.forEach(s => { by[s.role] = (by[s.role] || 0) + 1; });
    const failed = v.sessions.filter(s => s.exit !== null && s.exit !== 0).length;
    const passed = NG.GATES.filter(g => v.gates[g].some(a => a.ok)).length;
    const gates = h('span.p-r6-gates', NG.GATES.map(g => { const at = v.gates[g];
      return h('span.p-r6-gate', { title: 'the check at the end of ' + NG.stepName(g) + ' (gate ' + g + '): asked ' + plural(at.length, 'time') + ', said no ' + plural(at.filter(a => !a.ok).length, 'time') }, [h('code', g)].concat(at.length ? at.map(a => h('i.ng-sq.' + (a.ok ? 's-done' : 's-failed'))) : [h('i.ng-sq.s-pending')])); }));
    const laps = h('span.p-r6-laps', v.laps.slice(1).map(l => h('span', [h('code', 'lap ' + l.n), h('em' + (l.kind === 'refreeze' ? '' : '.is-you'), '↩ ' + l.reason)])));
    const dl = h('dl.p-r6-retro');
    const add = (k, big, rest) => dl.append(h('dt.ng-label', k), h('dd', [h('b', big)].concat(rest || [])));
    add('Checks · gates', passed + ' of ' + NG.GATES.length + ' passed · said no ' + plural(c.gateRefused, 'time'), [gates]);
    add('Role sessions', String(c.sessions), [h('span', Object.keys(by).map(r => r + ' ' + by[r]).join(' · ') + (failed ? ' · ' + failed + ' failed and was started again' : ''))]);
    add('Test matches · twins', NG.num(c.twins), [h('span', c.cells.total + ' comparisons in ' + NG.rec.stats.looks.length + (NG.rec.stats.looks.length === 1 ? ' pass' : ' passes') + ', a noise floor per strategy')]);
    if (v.r5.amend) add('Set aside · voided', v.r5.amend.rerun + ' comparisons', [h('span', 'amendment ' + v.r5.amend.id + ': run again on a newly frozen kernel, ' + v.r5.amend.kept + ' kept')]);
    add('Laps', String(v.laps.length), [laps]);
    return dl;
  }

  function files(v) {
    const item = (state, path, what, facts, status, tag) => h('li.ng-item.s-' + state, [h('span.ng-item-mark', h('i.ng-dot.s-' + state)),
      h('div', [h('div.ng-item-line', [h('code.ng-item-label', path), h('span.ng-item-status', status)]), h('p.p-r6-file', what), h('p.p-r6-facts', [facts].concat(tag ? [tag] : []))])]);
    const b = v.build, atB = !!(b && b.levels === 'boundary'), ul = h('ul.ng-items.p-r6-files');
    ul.append(item(atB ? 'done' : 'pending', 'dist/game.html', D.files.game,
      atB ? NG.num(Math.round(b.bytes / 1024)) + ' KB · one file · ' + (b.external ? b.external + ' external request' : 'no external request') + ' ' : 'still the build of ' + NG.stepName('r3') + ' (R3), every part at full detail ',
      atB ? 'built' : 'not built', h('span.ng-proposed', { tabindex: '0', title: 'This line reads a record nanogame does not write yet: ' + (D.proposed || '') }, 'needs a new record')));
    const tab = committed(v, 'BOUNDARY.md');
    ul.append(item(tab ? 'done' : 'pending', 'boundary/BOUNDARY.md', D.files.table, tab ? NG.rec.elements.length + ' rows' : 'not written yet', tab ? 'written' : 'not written'));
    const lacks = NG.rec.elements.map(e => ({ id: e.id, m: missing(v, e.id) })).filter(x => x.m), n = NG.rec.elements.length;
    ul.append(item(!lacks.length ? 'done' : lacks.some(x => x.m.refused) ? 'failed' : 'warn', 'boundary/boundary.json', D.files.json,
      (n - lacks.length) + ' / ' + n + ' elements complete' + (lacks.length ? ': ' + lacks.map(x => x.id + ' lacks ' + x.m.fields.join(', ')).join('; ') : '') + (v.freeze ? ' · kernelHash ' + v.freeze.hash + ' = the freeze' : ''),
      !lacks.length ? 'complete' : lacks.some(x => x.m.refused) ? 'refused' : 'incomplete'));
    const ret = committed(v, 'RETRO.md'), rr = refusal(v, 'docs/RETRO.md');
    ul.append(item(ret ? 'done' : rr ? 'failed' : 'pending', 'docs/RETRO.md', D.files.retro, ret ? 'holds the counts beside this list' : rr ? 'missing: named when the check said no' : 'not written yet', ret ? 'written' : rr ? 'check said no' : 'not written'));
    return ul;
  }

  NG.panel('r6', {
    render(root, v) {
      root.style.minHeight = root.offsetHeight + 'px';
      root.innerHTML = '';
      root.append(summary(v));
      root.append(h('div.ng-sub', [h('span.ng-label', 'The split')]));
      root.append(split(v));
      root.append(h('div.p-r6-under', [
        h('div', [h('div.ng-sub', [h('span.ng-label', 'What the retrospective counts')]), retro(v)]),
        h('div', [h('div.ng-sub', [h('span.ng-label', 'What stands where')]), files(v)])]));
      root.style.minHeight = '';
    }
  });
})();
