/* s01 · Choose the game: the run passport. One document of labelled rows: the fork of source classes with the one
   taken and why, what counts as truth for it, the scope, the version, the bench, the clean room (what is forbidden,
   what is screened, what was blocked), and where this class adds work. A row is drawn once the commit that brings
   it has passed; a block of the guard appears when it happened. */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h, D = NG.data.s01, RUN = NG.rec.run;
  const commitT = begin => (NG.rec.events.find(e => e.type === 'commit' && e.subject.indexOf(begin) === 0) || { t: Infinity }).t;
  const T = { init: commitT(D.from.init), card: commitT(D.from.card), clean: commitT(D.from.clean) };
  const wait = word => h('span.ng-chip.s-pending.p-s01-chip', h('span.ng-chip-t', word || 'not written yet'));
  const row = (label, body) => h('div.p-s01-row', [h('dt.ng-label', label), h('dd', body)]);
  const sub = (k, body) => h('div.p-s01-sub', [h('span.p-s01-k', k), h('span.p-s01-v', body)]);
  const dots = items => items.reduce((out, x, i) => out.concat(i ? [h('i.p-s01-sep', '·'), x] : [x]), []);

  NG.panel('s01', {
    render(root, v) {
      const has = k => v.t >= T[k], span = v.msSpan.s01, r1 = v.gates.r1.some(a => a.ok);
      root.innerHTML = '';
      root.append(h('div.p-s01-top', [h('b.p-s01-game', RUN.game), h('span.p-s01-mode', RUN.mode),
        h('span.ng-pill.is-small', RUN.unattended ? 'unattended · nobody is asked' : 'attended'),
        h('span.p-s01-when', span.t1 !== null ? NG.clock(span.t0) + ' – ' + NG.clock(span.t1, false) : 'since ' + NG.clock(span.t0 || 0))]));
      const rows = h('dl.p-s01-rows');

      /* the fork */
      const fork = h('div.p-s01-fork', D.classes.map(c => { const on = has('init') && c.id === D.chosen;
        return h('div.p-s01-class' + (on ? '.is-chosen' : ''), [h('span.p-s01-letter', { title: 'source class ' + c.id }, c.id), h('b', c.name), on ? h('span.ng-pill.is-small.p-s01-pick', 'chosen') : h('span'), h('small', c.when)]); }));
      rows.append(row('Source', [fork, h('p.p-s01-why', has('init') ? [h('span', 'chosen by ' + D.by), h('code', D.how), has('card') ? h('q', D.reason) : wait('reason not written yet')] : wait('not chosen yet'))]));

      /* truth */
      rows.append(row('Truth', has('card') ? h('p.p-s01-line', [h('b', D.truth.is), h('i.p-s01-sep', '·'), D.truth.gaps,
        r1 ? h('span.p-s01-after', [h('i.p-s01-to', '→'), h('b', String(D.truth.questions)), ' filed in ' + NG.stepName('r1') + ' (R1)']) : '']) : wait()));

      /* scope */
      rows.append(row('Scope', has('card') ? D.scope.map(g => sub(g.k, h('span.p-s01-chips', g.items.map(([word, sec]) =>
        h('span.ng-chip.p-s01-chip' + (g.out ? '.s-pending' : ''), [h('span.ng-chip-t', word), sec ? h('span.p-s01-sec', sec) : '']))))) : wait()));

      /* version: the check at the end of Rules (gate r1) is what checks that it is locked */
      rows.append(row('Version', has('card') ? h('p.p-s01-line', [h('b.p-s01-fig', D.version.value), D.version.says,
        h('span.p-s01-mark', r1 ? [h('i.ng-dot.s-done'), 'locked · the check at the end of ' + NG.stepName('r1') + ' (gate r1) confirmed it'] : [h('i.ng-dot.is-ring'), 'only said · the check at the end of ' + NG.stepName('r1') + ' (gate r1) will look'])]) : wait()));

      /* bench */
      const res = RUN.resources;
      rows.append(row('Bench', has('init') ? h('p.p-s01-line', dots([[h('b.p-s01-fig', String(res.cores)), 'cores'], [h('b.p-s01-fig', res.mem_gb + ' GiB'), 'memory'],
        [h('b.p-s01-fig', String(res.browsers)), 'browsers at once'], ['sandbox', h('b.p-s01-fig', RUN.sandbox)]].map(x => h('span.p-s01-fact', x)))) : wait('not set up yet')));

      /* clean room */
      const blocks = NG.events('guard', undefined, v.t);
      rows.append(row('Clean room', has('init') ? [
        sub('forbidden', h('p.p-s01-line', dots(D.cleanRoom.forbidden.map(x => h('span', x)).concat(has('clean') ? h('span', D.cleanRoom.game) : wait())))),
        sub('screened', h('p.p-s01-line', dots(D.cleanRoom.screened.map(x => h('span', x))).concat(h('span.p-s01-after', 'before every call')))),
        sub('blocked', blocks.length ? h('span.p-s01-blocks', blocks.map(b => h('span.p-s01-block', [h('i.ng-dot.s-failed'), h('b.p-s01-fig', NG.clock(b.t)), b.tool + ' · ' + (D.cleanRoom.causes[b.cause] || b.cause)])))
          : h('p.p-s01-line.is-quiet', 'nothing so far'))] : wait('not set up yet')));

      /* where this kind of source changes a step */
      rows.append(row('This source adds work at', has('init') ? h('ol.p-s01-adds', NG.rec.milestones.map(m => { const word = D.adds[m.id];
        return h('li.p-s01-add' + (word ? '' : '.is-none'), [h('b', { title: m.name + ' · ' + m.title }, [h('i'), NG.stepName(m.id), h('small', m.name)]), h('span', word || '')]); })) : wait('not chosen yet')));

      root.append(rows);
    }
  });
})();
