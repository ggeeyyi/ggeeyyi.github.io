/* The simple page: one persistent picture, one sentence, one bar, one way out. */
(function () {
  'use strict';
  const NG = window.NG, rec = NG.rec, MS = rec.milestones, $ = id => document.getElementById(id);
  const line = NG.mountLine($('sky'), { screen: new URLSearchParams(location.search).get('pic') !== 'line' });
  const total = MS.reduce((a, m) => a + m.weight, 0); let acc = 0; const ends = MS.map(m => (acc += m.weight) / total * 100);
  // the bar: a tick where each milestone ends (its gate); names under their share
  const bar = $('bar'); ends.slice(0, -1).forEach((at, i) => { const t = document.createElement('i'); t.className = 'ng-bar-tick'; t.style.setProperty('--at', at + '%'); t.dataset.gate = MS[i + 1] ? MS[i].id : ''; bar.append(t); });
  $('names').innerHTML = MS.map(m => '<span data-ms="' + m.id + '" style="flex:' + m.weight + ' 1 0">' + (m.id === 's01' ? '01' : m.name) + '</span>').join('');
  $('miles').innerHTML = MS.map(m => '<li data-ms="' + m.id + '"><i class="ng-dot"></i>' + m.name + '</li>').join('');
  $('title').textContent = rec.run.game;
  const STEPS = ['plan', 'pilot', 'formal', 'judge', 'combined', 'adversary', 'visibility', 'appearance'];
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  let lastKey = '';
  const fit = () => { $('sky').style.marginTop = (document.querySelector('.ng-top').offsetHeight + 6) + 'px'; $('sky').style.marginBottom = (document.querySelector('.ng-foot').offsetHeight + $('line').offsetHeight + 46) + 'px'; };
  addEventListener('resize', fit);

  NG.player.on(v => {
    line.show(v);
    const c = v.counts, st = v.state === 'delivered' ? 's-done' : v.state === 'needs_you' ? 's-warn' : 's-active';
    $('pill').className = 'ng-pill ' + st; $('pill').innerHTML = v.state === 'running' ? '<i class="ng-spin" aria-hidden="true"></i>' + (v.word === 'WAITING' ? 'Running' : 'Running') : v.state === 'needs_you' ? 'Needs you' : 'Delivered';
    $('time').textContent = NG.dur(v.elapsed);
    $('detail').href = NG.player.href('detail.html'); $('notice-go').href = NG.player.href('detail.html');
    const playable = v.msState.r3 === 'done'; $('play').hidden = !playable; $('play').href = NG.player.href('detail.html', '&m=r3'); $('play').title = 'In the product this opens dist/game.html; here, the stage that built it';
    // the one line: the lead's own sentence while it simply works; the page's words for what the logs say and the lead does not
    const live = Object.values(v.elements).filter(e => e.measuring), plain = v.now.actor === 'lead' && v.now.by === 'lead' && v.status; let since = plain ? v.status.t : v.now.since;
    let text = v.done ? 'Delivered. ' + c.classes.K + ' elements stay in the kernel, ' + c.classes.D + ' go to diffusion, ' + c.classes.U + ' is uncovered.' : v.blocked ? 'Blocked at ' + v.ms.name + ': waiting for you.' : v.now.short || (plain ? cap(v.status.text) + '.' : v.now.sentence);
    if (!v.done && !v.blocked && live.length && v.now.actor === 'lead') { const e = NG.EL[live[0].id], m = NG.events('measure', -1, v.t).pop(); text = 'Measuring ' + e.id + ' ' + e.name + ' at ' + m.levels.join(', ') + ': look ' + m.look + ' of 3, ' + c.cells.decided + ' of ' + c.cells.total + ' cells decided.'; since = m.t; }
    const age = v.done ? '' : ' · ' + NG.dur(v.t - since);
    $('line').className = 'ng-line ' + (v.done ? 's-done' : v.blocked ? 's-warn' : (v.now.by === 'gate' ? 's-failed' : ''));
    $('line').innerHTML = NG.esc(text.replace(/\.\.$/, '.')) + '<span class="ng-since">' + age + '</span>';
    $('notice').hidden = !v.blocked; if (v.blocked) $('notice-text').textContent = cap(v.blocked.text) + '.';
    // before anything can be drawn: the eight milestones in the middle
    const early = !c.rules.written; $('start').hidden = !early;
    if (early) $('miles').querySelectorAll('li').forEach(li => { li.className = 'ng-mile s-' + (v.msState[li.dataset.ms] === 'active' ? 'active is-next' : v.msState[li.dataset.ms]); });
    // under the sentence: R4's rounds, R5's steps
    const key = v.ms.id + '|' + c.rounds + '|' + v.r5.stage + '|' + v.r5.look + '|' + v.done + '|' + c.clean;
    if (key !== lastKey) { lastKey = key; let html = '';
      if (v.ms.id === 'r4' && !v.done) html = '<span class="sp-u-l">rounds</span>' + c.newByRound.map((n, i) => '<i class="ng-sq ' + (n ? 's-failed' : 's-done') + '" title="round ' + (i + 1) + ': ' + n + ' new P0/P1"></i>').join('') + '<i class="ng-sq s-pending"></i><span class="sp-u-r">clean ' + c.clean + ' / 2</span>';
      else if (v.ms.id === 'r5' && !v.done && v.r5.stage) html = STEPS.map(s => '<span class="sp-step ' + (s === v.r5.stage ? 'is-now' : STEPS.indexOf(s) < STEPS.indexOf(v.r5.stage) ? 'is-done' : '') + '">' + s + (s === 'formal' && v.r5.stage === 'formal' ? ' · look ' + Math.max(1, v.r5.look + (v.r5.look < 3 ? 1 : 0)) + ' of 3' : '') + '</span>').join('');
      $('under').innerHTML = html; }
    // the foot
    $('stage').textContent = 'Milestone ' + v.ms.n + ' of 8 · ' + v.ms.name + ' ' + v.ms.title;
    const r = c.rules, parts = [];
    if (r.written) parts.push(['rules', r.verified ? r.verified + ' / ' + r.total + ' verified' : r.cited ? r.cited + ' / ' + r.total + ' cited' : r.kernel ? r.kernel + ' / ' + r.total + ' in the kernel' : r.written + ' on cards', r.verified ? 's-done' : 's-active', 'rules']);
    if (c.elements.listed) parts.push(['elements', v.done || v.r5.declared ? 'K ' + c.classes.K + ' · D ' + c.classes.D + ' · U ' + c.classes.U : v.r5.plan ? c.elements.settled + ' / ' + c.elements.total + ' settled' : c.elements.listed + ' listed', v.done ? 's-done' : 's-active', 'elements']);
    if (c.twins) parts.push(['evidence', NG.num(c.twins) + ' twin matches', 's-done', '']); else if (c.expectations) parts.push(['evidence', c.expectations + ' expectations', 's-done', '']);
    $('counts').innerHTML = parts.map(p => '<span data-em="' + p[3] + '"><i class="ng-dot ' + p[2] + '"></i>' + p[0] + ' ' + p[1] + '</span>').join('');
    $('percent').textContent = v.percent + '%';
    bar.className = 'ng-bar ' + (v.done ? 's-done' : v.blocked ? 's-warn' : ''); bar.style.setProperty('--value', v.percent + '%'); bar.setAttribute('aria-valuenow', v.percent);
    const i = v.ms.n - 1; bar.style.setProperty('--now-left', (i ? ends[i - 1] : 0) + '%'); bar.style.setProperty('--now-width', (ends[i] - (i ? ends[i - 1] : 0)) + '%');
    bar.querySelectorAll('.sp-notch').forEach(n => n.remove());
    NG.GATES.forEach(g => { const at = ends[MS.findIndex(m => m.id === g)]; v.gates[g].forEach((a, k) => { if (a.ok) return; const n = document.createElement('i'); n.className = 'sp-notch'; n.style.left = 'calc(' + at + '% - ' + (5 + k * 5) + 'px)'; n.title = 'gate ' + g + ' refused · ' + NG.clock(a.t); bar.append(n); }); });
    bar.querySelectorAll('.ng-bar-tick').forEach((tk, k) => tk.classList.toggle('is-passed', v.msState[MS[k].id] === 'done'));
    $('names').querySelectorAll('span').forEach(s => { const stt = v.msState[s.dataset.ms]; s.className = stt === 'done' ? 'is-done' : stt === 'pending' ? '' : 'is-now'; });
    fit();
  });
  // the counts are the legend: pointing at one lights what it counts
  $('counts').addEventListener('pointerover', e => { const s = e.target.closest('span[data-em]'); if (!s) return; line.emphasize(s.dataset.em === 'rules' ? rec.rules.map(r => r.id) : s.dataset.em === 'elements' ? rec.elements.map(x => x.id) : null); });
  $('counts').addEventListener('pointerleave', () => line.emphasize(null));
})();
