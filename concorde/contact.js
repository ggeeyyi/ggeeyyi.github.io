(() => {
  'use strict';
  const root = document.getElementById('contact');
  if (!root) return;

  const $ = key => root.querySelector(`[data-${key}]`);
  const FPS = 24, COUNT = 25, LAST = 24, ZERO = 12;
  const STROKE = .21, KNOT = 1852 / 3600, RAD = Math.PI / 180;
  const { cos, tan, exp, max, min, abs, round, floor } = Math;
  const clamp = v => max(0, min(1, v));
  const smooth = v => (v = clamp(v)) * v * (3 - 2 * v);

  // Every function takes n, the number of frames from the event. Metres and m/s.
  // Landing constants from arrival.py. The leg starts to move as the front pair lands, at n = 4.
  const V0 = 172 * KNOT - 3 * cos(26 * RAD);
  const SINK = 1.04;
  const STROKE_RATE = -.51 * 10 / (FPS * cos((9.1 - .26 * smooth(4 / 19)) * RAD));

  const MODES = {
    b: { // departure.py, b = 197 + n
      frame: 638, at: 17, top: .43, name: 'Tyre gap', event: 'release',
      events: [[12, 'Release', 'after']],
      gap: n => { const t = max(0, n / FPS); return 1.65 * t * t - .066 * t ** 3; },
      leg: n => STROKE * (.2 * smooth((n + 66) / 53) + .8 * smooth((n + 28) / 28)),
      speed: n => 190 * KNOT - 10.2 * cos(9 * RAD) + 20 * KNOT * n / 84,
      phase: n => n < 0 ? 'The nose is up and the legs are stretching. The tyres still touch.'
        : n ? 'The wheels hang at full stretch and keep spinning as the gap opens.'
        : 'The legs run out of stroke at 210 mm. This is the last frame on the runway.'
    },
    i: { // arrival.py, F = 113 + n. Recoil starts at n = 14, past the last frame here.
      frame: 4099, at: 14, top: .95, name: 'Rear tyre gap', event: 'first touch',
      events: [[12, 'Rear pair', 'before'], [16, 'Front pair', 'after']],
      gap: n => { const t = max(0, -n / FPS); return SINK * t + (V0 * tan(3 * RAD) - SINK) * (t - .95 * (1 - exp(-t / .95))); },
      leg: n => { const u = clamp((n - 4) / 10); return STROKE * (1 - smooth(u)) + u * (1 - u) ** 2 * STROKE_RATE; },
      speed: n => { const t = max(0, (n - 4) / FPS); return V0 - 1.44 * (t - .75 * (1 - exp(-t / .75))); },
      phase: n => n < 0 ? 'The rear pair hangs lowest. None of the wheels are turning yet.'
        : n < 4 ? 'The rear tyres touch and begin to spin. The front pair is still in the air.'
        : 'The front pair lands four frames later, and the leg starts to compress.'
    }
  };

  const still = $('still'), track = $('track'), range = $('range'), play = $('play');
  const url = (key, i) => `assets/motion/${key}-${i}.webp`;
  const centre = i => `${(i + .5) / COUNT * 100}%`;
  const mm = v => round(v * 1000);
  let mode = 'b', timer = 0, resume = false;

  for (const key in MODES) {
    const m = MODES[key];
    m.y = v => 100 * (1 - v / m.top);
    m.cells = Array.from({ length: COUNT }, (_, i) =>
      Object.assign(new Image(), { loading: 'lazy', alt: '', draggable: false, src: url(key, i) }));
    m.strip = $(`strip="${key}"`);
    m.strip.append(...m.cells);
  }
  const load = key => MODES[key].cells.forEach(cell => { cell.loading = 'eager'; });

  function draw() {
    const m = MODES[mode], n = m.at - ZERO, gap = m.gap(n), leg = m.leg(n), src = url(mode, m.at);
    if (still.getAttribute('src') !== src) still.src = src;
    still.alt = `Concorde’s ${mode === 'i' && n < 4 ? 'rear ' : ''}main wheels ${gap ? `${mm(gap)} mm above` : 'on'} the runway`;
    track.style.cssText = `--x:${centre(m.at)};--shift:${-(m.at + .5) / COUNT * 100}%;--gap:${m.y(gap)}%;--leg:${m.y(leg)}%;--full:${m.y(STROKE)}%`;
    m.cells.forEach((cell, i) => cell.classList.toggle('is-on', i === m.at));
    $('events').querySelectorAll('button').forEach(b => b.classList.toggle('is-on', +b.dataset.at === m.at));
    $('gap').textContent = mm(gap);
    $('leg').textContent = mm(leg);
    $('speed').textContent = round(m.speed(n) * 3.6);
    $('phase').textContent = m.phase(n);
    $('offset').textContent = `${n < 0 ? '−' : n ? '+' : ''}${(abs(n) / FPS).toFixed(3)} s`;
    const s = floor((m.frame + n) / FPS);
    $('film-time').textContent = `${String(floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    range.value = m.at;
    range.setAttribute('aria-valuetext', `${n ? `${abs(n)} frame${abs(n) > 1 ? 's' : ''} ${n < 0 ? 'before' : 'after'} ${m.event}` : m.event}, ${m.name.toLowerCase()} ${mm(gap)} mm, leg extension ${mm(leg)} mm`);
  }

  function setMode(key) {
    halt();
    mode = key;
    const m = MODES[key];
    const line = (fn, step) => Array.from({ length: LAST * step + 1 }, (_, k) => `${k / step + .5} ${m.y(fn(k / step - ZERO)).toFixed(2)}`);
    const gap = `M${line(m.gap, 8).join('L')}`;
    $('gap-line').setAttribute('d', gap);
    $('air').setAttribute('d', `${gap}L24.5 100L.5 100Z`);
    $('leg-line').setAttribute('d', `M${line(m.leg, 8).join('L')}`);
    $('ticks').setAttribute('d', line(m.gap, 1).map(p => `M${p}h.001`).join(''));
    $('gap-name').textContent = m.name;
    $('events').innerHTML = m.events.map(([i, label, side]) => `<button type="button" class="is-${side}" data-at="${i}" style="left:${centre(i)}">${label}</button>`).join('');
    $('modes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === key));
    for (const k in MODES) MODES[k].strip.hidden = k !== key;
    draw();
  }

  const go = i => { MODES[mode].at = max(0, min(LAST, i)); draw(); };
  const playing = on => { play.classList.toggle('is-playing', on); $('play-label').textContent = on ? 'Pause' : 'Replay at ¼ speed'; };
  function halt() { clearInterval(timer); timer = 0; resume = false; playing(false); }
  const act = i => { halt(); go(i); };

  play.addEventListener('click', () => {
    if (timer) { halt(); resume = true; return; }
    const m = MODES[mode];
    if (!resume || m.at === LAST) go(0);
    load(mode);
    playing(true);
    timer = setInterval(() => { // 24 fps at quarter speed. Waits for a frame that is still loading.
      if (!m.cells[m.at].complete || !m.cells[m.at + 1].complete) return;
      go(m.at + 1);
      if (m.at === LAST) halt();
    }, 4000 / FPS);
  });

  function drag(el, pick) {
    let from = null;
    const move = e => act(pick(e, el.getBoundingClientRect(), from));
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      from = { x: e.clientX, at: MODES[mode].at };
      el.setPointerCapture(e.pointerId);
      if (e.pointerType === 'mouse') move(e);
    });
    el.addEventListener('pointermove', e => { if (from) move(e); });
    el.addEventListener('pointerup', e => { if (from) { move(e); from = null; range.focus({ preventScroll: true }); } });
    el.addEventListener('pointercancel', () => { from = null; });
  }
  drag(track, (e, r) => floor((e.clientX - r.left) / r.width * COUNT));
  drag(still, (e, r, from) => from.at + round((e.clientX - from.x) / r.width * LAST));

  range.addEventListener('input', () => act(+range.value));
  range.addEventListener('keydown', e => {
    const step = { PageUp: 1, PageDown: -1 }[e.key] || (e.shiftKey && { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]);
    if (!step) return;
    e.preventDefault();
    const { at, events } = MODES[mode], stops = [0, ...events.map(x => x[0]), LAST];
    act(step > 0 ? stops.find(s => s > at) ?? LAST : stops.reverse().find(s => s < at) ?? 0);
  });
  $('events').addEventListener('click', e => { if (e.target.dataset.at) act(+e.target.dataset.at); });
  $('modes').addEventListener('click', e => { const key = e.target.dataset.mode; if (key && key !== mode) setMode(key); });
  for (const type of ['pointerover', 'focusin']) $('modes').addEventListener(type, e => { if (e.target.dataset.mode) load(e.target.dataset.mode); });
  $('film').addEventListener('click', () => { halt(); const m = MODES[mode]; window.playFilm?.((m.frame + m.at - ZERO) / FPS); });

  for (const key of ['modes', 'striptime', 'actions']) $(key).hidden = false;
  setMode('b');
})();
