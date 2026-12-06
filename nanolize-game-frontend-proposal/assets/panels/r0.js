/* r0 · Environment: the bench as gate r0 asks for it. One block: the task card, ENV, the six record files, the
   three commands, each with its state at this moment: checked by the gate, only said (the commits say so, the gate
   has not looked since, or never looks), missing at the gate, or not there yet. */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h, D = NG.data.r0, RUN = NG.rec.run;
  const DOCS = ['STATUS.md', 'DECISIONS.md', 'PROGRESS.md', 'SOURCES.md', 'VERIFY.md', 'HANDOFF.md'];
  const commitT = begin => (NG.rec.events.find(e => e.type === 'commit' && e.subject.indexOf(begin) === 0) || { t: Infinity }).t;
  const DOT = { checked: 'i.ng-dot.s-done', said: 'i.ng-dot.is-ring', missing: 'i.ng-dot.s-failed', absent: 'i.ng-dot.s-pending' };
  const WORD = { checked: 'seen by the check', said: 'only said: no check has looked', missing: 'missing when the check looked', absent: 'not there yet' };

  NG.panel('r0', {
    render(root, v) {
      const at = v.gates.r0, last = at[at.length - 1], seen = {};
      /* the state of one thing the gate reads: `key` is how a refusal names it, `since` the commit that brought it */
      const state = (key, since, never) => {
        const t = commitT(since), named = !!last && !last.ok && last.fails.some(f => f.what.indexOf(key) >= 0);
        const s = v.t < t ? (named ? 'missing' : 'absent') : !never && last && last.t >= t && !named ? 'checked' : 'said';
        seen[s] = true; return s;
      };
      const item = (s, name, asks) => h('span.p-r0-it.is-' + s, { title: WORD[s] }, [h(DOT[s]), h('b', name), asks ? h('em', s === 'missing' ? 'not set' : s === 'absent' ? WORD.absent : asks) : '']);
      const row = (label, body) => h('div.p-r0-row', [h('dt.ng-label', label), h('dd', body)]);
      const res = RUN.resources, docs = state('docs/', D.from.docs);

      root.innerHTML = '';
      root.append(h('div.ng-sub', h('span.ng-label', 'The tools · as the check at the end of this step (gate r0) reads them')));
      root.append(h('dl.p-r0-rows', [
        row('Task card', item(state('DEV_SPEC.md', D.from['DEV_SPEC.md']), 'DEV_SPEC.md', 'not empty')),
        row('Environment', [item(state('ENV.md', D.from['ENV.md']), 'ENV.md', 'not empty'),
          h('span.p-r0-env', res.cores + ' cores · ' + res.mem_gb + ' GiB · ' + res.browsers + ' browsers · sandbox ' + RUN.sandbox)]),
        row('Records', [h('span.p-r0-dir', 'docs/')].concat(DOCS.map(f => item(docs, f)), h('span.p-r0-env', 'six files exist'))),
        row('Commands', [item(state('commands.test', D.from['commands.test']), 'test', 'exits 0'), item(state('commands.verify', D.from['commands.verify']), 'verify', 'declared'),
          item(state('commands.build', D.from['commands.build']), 'build', 'declared')]),
        row('No check reads', D.built.map(b => item(state(b.commit, b.commit, true), b.name, b.says)))
      ]));
      root.append(h('ul.ng-key', ['checked', 'said', 'missing', 'absent'].filter(s => seen[s]).map(s => h('li', [h(DOT[s]), WORD[s]]))));
    }
  });
})();
