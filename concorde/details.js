/* Details. Inspect points, close-ups and the archive that goes with them. */
(() => {
  'use strict';

  const WHOLE = { x: .5, y: .5, z: 1 };
  const DEEPEST = 6;
  const TAP_ZOOM = 2.6;

  /* Content hashes for each still, 4K plate and thumbnail. */
  const FRESH = {
    'k-s1': ['fd6d0d6d14', '1685a37da7', '13562ee1b1'],
    'g-s3': ['82aceff1d4', 'e8cbae6f06', 'e88e611d11'],
    'a-s3': ['2474b90e63', 'c69c204cbd', 'f1fd0d28f4'],
    'f-s1': ['ebfece753f', 'd09d2c26db', '360e063421'],
    'f-s3': ['c565f4e4b3', 'dd4ad3309a', 'b8858cef40']
  };
  const picture = (shot, size) => {
    const mark = FRESH[shot]?.[['stills', 'plates', 'thumb'].indexOf(size)];
    return `assets/${size}/${shot}.webp${mark ? `?v=${mark}` : ''}`;
  };

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const pct = v => `${+(v * 100).toFixed(4)}%`;
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const icon = id => `<svg aria-hidden="true" focusable="false"><use href="#dt-i-${id}"></use></svg>`;

  const make = (tag, cls, html = '') => {
    const node = document.createElement(tag);
    if (tag === 'button') node.type = 'button';
    node.className = cls;
    node.innerHTML = html;
    return node;
  };

  /* One look. A stage that can hold several pictures, plus its notes. */

  function createLook(el, hooks) {
    const title = el.querySelector('.dt-name');
    const figure = el.querySelector('.dt-figure');
    const stage = el.querySelector('.dt-stage');
    const cap = el.querySelector('.dt-cap');
    const capKind = cap.querySelector('b');
    const capTitle = cap.querySelector('i');
    const side = el.querySelector('.dt-notes');

    /* Pictures. The main film frame, other film frames and flat sheets. */

    const views = new Map();

    const addView = (id, data) => {
      if (!views.has(id)) views.set(id, { ratio: 16 / 9, cam: { ...WHOLE }, ...data });
      return views.get(id);
    };

    const filmView = (d, alt) => addView(d.shot, {
      kind: 'Film frame',
      whole: 'Whole frame',
      title: d.title,
      time: Number(d.t),
      alt,
      src: picture(d.shot, 'stills'),
      full: picture(d.shot, 'plates'),
      small: picture(d.shot, 'thumb')
    });

    const sheetView = d => addView(d.ref, {
      kind: d.kind,
      whole: 'Whole sheet',
      title: d.title,
      alt: d.alt,
      sheet: true,
      src: d.ref,
      full: d.ref,
      small: d.ref
    });

    const main = filmView(stage.dataset, stage.querySelector('img').alt);
    main.el = stage.querySelector('.dt-frame');
    main.still = main.el.querySelector('img');

    /* Points. Where the pin sits and how the camera frames it. */

    const points = [...el.querySelectorAll('.dt-note')].map(note => {
      const d = note.dataset;
      const [x, y] = (d.at || '.5 .5').split(' ').map(Number);
      const [cx, cy, cz] = (d.cam || '.5 .5 1').split(' ').map(Number);
      return {
        note, x, y,
        marked: Boolean(d.at),
        label: note.querySelector('h4').textContent,
        cam: { x: cx, y: cy, z: cz },
        view: d.ref ? sheetView(d) : d.shot ? filmView(d, d.alt) : main
      };
    });

    let view = main;
    let active = 0;
    let dressed = false;

    const inside = () => view.cam.z > 1.01;

    /* Controls */

    const play = make('button', 'dt-play', `${icon('play')}<span class="dt-from">Play from</span><span class="dt-clock"></span>`);
    const zoom = make('button', 'dt-zoom', `${icon('zoom')}<span>Zoom in</span>`);
    const full = make('button', 'dt-full', icon('full'));
    const tools = make('span', 'dt-tools');
    const time = play.querySelector('.dt-clock');
    tools.append(play, zoom, full);
    cap.append(tools);

    const inset = make('button', 'dt-inset',
      '<span class="dt-mini"><img alt="" decoding="async" draggable="false"><i></i></span><span class="dt-mini-name"></span>');
    const mini = inset.querySelector('.dt-mini');
    const miniImg = mini.querySelector('img');
    const miniBox = mini.querySelector('i');
    const miniName = inset.querySelector('.dt-mini-name');
    stage.append(inset);

    stage.tabIndex = 0;
    stage.setAttribute('role', 'group');
    stage.setAttribute('aria-describedby', 'dt-keys');

    const picks = make('div', 'dt-picks');
    picks.setAttribute('role', 'group');
    picks.setAttribute('aria-label', 'Points to inspect');
    points.forEach((p, i) => {
      p.pick = make('button', 'dt-pick', '<span class="dt-crop"></span>');
      p.pick.append(p.label);
      p.crop = p.pick.firstElementChild;
      p.pick.classList.toggle('is-archive', p.view.kind === 'Archive');
      p.pick.addEventListener('click', () => {
        const shown = i === active && view === p.view && inside();
        choose(i, !shown);
        bring();
      });
      p.pick.addEventListener('pointerenter', () => p.pin && p.pin.classList.add('is-hot'));
      p.pick.addEventListener('pointerleave', () => p.pin && p.pin.classList.remove('is-hot'));
      picks.append(p.pick);
    });
    side.prepend(picks);

    const nav = make('div', 'dt-step');
    [['prev', -1], ['next', 1]].forEach(([dir, by]) => {
      const b = make('button', `dt-${dir}`, dir === 'prev' ? icon('step') : '');
      b.append(make('span', '', hooks[dir]));
      if (dir === 'next') b.insertAdjacentHTML('beforeend', icon('step'));
      b.setAttribute('aria-label', `${dir === 'prev' ? 'Previous' : 'Next'}, ${hooks[dir]}`);
      b.addEventListener('click', () => hooks.step(by));
      nav.append(b);
    });
    side.append(nav);

    function addPins(v) {
      points.forEach((p, i) => {
        if (p.view !== v || !p.marked) return;
        p.pin = make('button', 'dt-pin', `<span>${p.label}</span>`);
        p.pin.classList.toggle('is-left', p.x > .7);
        p.pin.style.left = pct(p.x);
        p.pin.style.top = pct(p.y);
        p.pin.setAttribute('aria-label', `Inspect ${p.label}`);
        p.pin.setAttribute('aria-pressed', String(i === active));
        p.pin.addEventListener('click', () => {
          choose(i, true);
          stage.focus({ preventScroll: true });
        });
        v.el.append(p.pin);
      });
    }

    function mount(v) {
      if (v.el) return;
      v.el = make('div', 'dt-frame');
      v.still = make('img', 'dt-still');
      v.still.alt = v.alt;
      v.still.decoding = 'async';
      v.still.draggable = false;
      if (v.sheet) {
        v.still.addEventListener('load', () => {
          v.ratio = v.still.naturalWidth / v.still.naturalHeight;
          settle();
        });
      } else {
        v.el.style.backgroundImage = `url("${v.small}")`;
      }
      v.still.src = v.src;
      v.el.append(v.still);
      addPins(v);
      inset.before(v.el);
    }

    /* Camera. x and y are the centre of the view as a share of the picture. */

    function place() {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H) return;
      const c = view.cam;
      const fw = Math.min(1, view.ratio / (W / H));
      const fh = Math.min(1, (W / H) / view.ratio);
      const w = Math.min(1, 1 / (c.z * fw));
      const h = Math.min(1, 1 / (c.z * fh));
      c.x = clamp(c.x, w / 2, 1 - w / 2);
      c.y = clamp(c.y, h / 2, 1 - h / 2);

      view.el.style.width = pct(fw);
      view.el.style.height = pct(fh);
      view.el.style.transform = `translate(${pct((.5 - c.x) * c.z)}, ${pct((.5 - c.y) * c.z)}) scale(${c.z})`;
      stage.classList.toggle('is-in', inside());
      zoom.hidden = !view.sheet || inside();

      const near = points[active];
      const other = inside() ? view : view !== main ? main : near.view !== main ? near.view : null;
      inset.classList.toggle('is-on', Boolean(other));
      if (!other) return;
      if (miniImg.getAttribute('src') !== other.small) miniImg.src = other.small;
      mini.style.aspectRatio = String(other.ratio);
      miniName.textContent = inside() ? view.whole : other !== main ? near.label : view.sheet ? 'Film frame' : title.textContent;
      inset.setAttribute('aria-label', `Show ${miniName.textContent}`);
      miniBox.hidden = !inside();
      miniBox.style.left = pct(c.x - w / 2);
      miniBox.style.top = pct(c.y - h / 2);
      miniBox.style.width = pct(w);
      miniBox.style.height = pct(h);
    }

    function show(next, cam) {
      if (next !== view) {
        const last = view;
        mount(next);
        view = next;
        view.cam = { ...WHOLE };
        view.el.classList.add('is-cut');
        place();
        view.el.getBoundingClientRect();
        view.el.classList.remove('is-cut');
        last.el.classList.remove('is-on');
        view.el.classList.add('is-on');
      }
      view.cam = { ...cam };
      place();
      sharpen();
      caption();
    }

    function choose(i, close) {
      active = i;
      points.forEach((p, k) => {
        p.note.hidden = k !== i;
        p.pick.setAttribute('aria-pressed', String(k === i));
        if (p.pin) p.pin.setAttribute('aria-pressed', String(k === i));
      });
      show(points[i].view, close ? points[i].cam : WHOLE);
    }

    function caption() {
      capKind.textContent = view.kind;
      capTitle.textContent = view.title;
      cap.classList.toggle('is-archive', view.kind === 'Archive');
      play.hidden = Boolean(view.sheet);
      if (!view.sheet) {
        time.textContent = clock(view.time);
        play.setAttribute('aria-label', `Play from ${clock(view.time)}, ${view.title}`);
      }
      full.setAttribute('aria-label', view.sheet ? 'Open the full sheet' : 'Open the full frame');
      stage.setAttribute('aria-label', `${view.kind}, ${view.title}`);
    }

    /* The 3840 px plate is fetched only when a close-up needs more than the still holds. */

    function sharpen() {
      const v = view;
      const link = navigator.connection;
      if (v.sheet || v.plate || !inside() || (link && link.saveData)) return;
      const need = stage.clientWidth * v.cam.z * Math.min(window.devicePixelRatio || 1, 3);
      if (v.still.naturalWidth >= need) return;
      const img = make('img', 'dt-plate');
      img.alt = '';
      img.decoding = 'async';
      img.draggable = false;
      img.src = v.full;
      v.plate = img;
      img.decode().then(() => {
        if (v.plate !== img) return;
        v.still.after(img);
        img.getBoundingClientRect();
        img.classList.add('is-on');
      }, () => {
        if (v.plate === img) v.plate = null;
      });
    }

    /* Small crops beside the picture */

    function crops() {
      points.forEach(p => {
        const r = p.crop.clientWidth / p.crop.clientHeight;
        if (!r || p.view.sheet) return;
        const z = Math.max(p.view.ratio / r * 1.02, p.cam.z * 1.2);
        const k = z * r / p.view.ratio;
        const at = (c, n) => pct(n > 1.001 ? clamp((c * n - .5) / (n - 1), 0, 1) : .5);
        p.crop.style.backgroundSize = `${pct(z)} auto`;
        p.crop.style.backgroundPosition = `${at(p.x, z)} ${at(p.y, k)}`;
      });
    }

    function dress() {
      if (!dressed) {
        dressed = true;
        main.el.style.backgroundImage = `url("${main.small}")`;
        points.forEach(p => { p.crop.style.backgroundImage = `url("${p.view.src}")`; });
      }
      crops();
    }

    /* Apply the current state without motion */

    function settle() {
      stage.classList.add('is-cut');
      place();
      stage.getBoundingClientRect();
      stage.classList.remove('is-cut');
    }

    function bring() {
      const r = stage.getBoundingClientRect();
      if (r.top > r.height * -.25 && r.top < window.innerHeight * .8) return;
      figure.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    }

    /* Buttons */

    play.addEventListener('click', () => {
      if (typeof window.playFilm === 'function') window.playFilm(view.time);
    });

    zoom.addEventListener('click', () => {
      view.cam = { ...WHOLE, z: TAP_ZOOM };
      place();
      stage.focus({ preventScroll: true });
    });

    full.addEventListener('click', () => {
      if (typeof window.openStill === 'function') window.openStill(view.full, view.title);
      else window.open(view.full, '_blank', 'noopener');
    });

    inset.addEventListener('click', () => {
      if (inside()) show(view, WHOLE);
      else if (view !== main) show(main, WHOLE);
      else show(points[active].view, points[active].cam);
      if (!inset.classList.contains('is-on')) stage.focus({ preventScroll: true });
    });

    /* Pointer. Tap to zoom or recentre, drag to move, pinch to scale, swipe to step. */

    const held = new Map();
    let grip = null;
    let wheeling = 0;

    function lens() {
      const r = stage.getBoundingClientRect();
      const s = r.width / r.height;
      return {
        cx: r.left + r.width / 2,
        cy: r.top + r.height / 2,
        w: r.width * Math.min(1, view.ratio / s),
        h: r.height * Math.min(1, s / view.ratio)
      };
    }

    function under(x, y) {
      const l = lens();
      const c = view.cam;
      return { x: c.x + (x - l.cx) / (l.w * c.z), y: c.y + (y - l.cy) / (l.h * c.z) };
    }

    function carry(at, x, y, z) {
      const l = lens();
      view.cam = { x: at.x - (x - l.cx) / (l.w * z), y: at.y - (y - l.cy) / (l.h * z), z };
      place();
    }

    function middle() {
      const [a, b = a] = [...held.values()];
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) };
    }

    function hold() {
      const m = middle();
      const pinched = held.size > 1 || Boolean(grip && grip.pinched);
      grip = { ...m, z: view.cam.z, at: under(m.x, m.y), pinched, moved: pinched };
    }

    stage.addEventListener('pointerdown', e => {
      if (e.button || held.size > 1 || e.target.closest('button')) return;
      held.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stage.setPointerCapture(e.pointerId);
      hold();
    });

    stage.addEventListener('pointermove', e => {
      if (!held.has(e.pointerId)) return;
      held.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const m = middle();
      if (!grip.moved && Math.hypot(m.x - grip.x, m.y - grip.y) < 6) return;
      grip.moved = true;
      if (held.size === 1 && !inside()) return;
      stage.classList.add('is-held');
      carry(grip.at, m.x, m.y, clamp(grip.gap ? grip.z * m.gap / grip.gap : view.cam.z, 1, DEEPEST));
    });

    function release(e) {
      if (!held.delete(e.pointerId)) return;
      if (held.size) { hold(); return; }
      stage.classList.remove('is-held');
      const g = grip;
      grip = null;
      if (e.type !== 'pointerup') return;
      if (!g.moved) {
        const p = under(e.clientX, e.clientY);
        if (p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) return;
        view.cam = { ...p, z: inside() ? view.cam.z : TAP_ZOOM };
        place();
        sharpen();
        return;
      }
      if (inside()) { sharpen(); return; }
      const dx = e.clientX - g.x;
      const dy = e.clientY - g.y;
      if (!g.pinched && e.pointerType !== 'mouse' && Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        hooks.swipe(dx < 0 ? 1 : -1);
      }
    }

    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);

    stage.addEventListener('wheel', e => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      stage.classList.add('is-held');
      clearTimeout(wheeling);
      wheeling = setTimeout(() => {
        stage.classList.remove('is-held');
        sharpen();
      }, 160);
      carry(under(e.clientX, e.clientY), e.clientX, e.clientY, clamp(view.cam.z * Math.exp(-e.deltaY / 120), 1, DEEPEST));
    }, { passive: false });

    stage.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target !== stage && e.key !== 'Escape') return;
      const c = view.cam;
      const by = .3 / c.z;
      const move = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[e.key];
      if (move && inside()) { c.x += move[0]; c.y += move[1]; }
      else if (e.key === '+' || e.key === '=') c.z = Math.min(DEEPEST, c.z * 1.5);
      else if (e.key === '-' && inside()) c.z = Math.max(1, c.z / 1.5);
      else if ((e.key === 'Escape' || e.key === '0') && inside()) view.cam = { ...WHOLE };
      else return;
      e.preventDefault();
      place();
      sharpen();
      if (e.target !== stage) stage.focus({ preventScroll: true });
    });

    new ResizeObserver(() => {
      settle();
      if (dressed) crops();
    }).observe(stage);

    addPins(main);

    return {
      el, title, main, dress,
      enter() {
        stage.classList.add('is-cut');
        choose(0, false);
        stage.getBoundingClientRect();
        stage.classList.remove('is-cut');
      },
      leave() {
        views.forEach(v => {
          if (v.plate) v.plate.remove();
          v.plate = null;
        });
      }
    };
  }

  /* The set of looks */

  function start(root) {
    const tabs = [...root.querySelectorAll('.dt-tab')];
    const names = tabs.map(t => t.textContent.trim());
    const wrap = i => (i + tabs.length) % tabs.length;
    let now = 0;
    let near = false;
    let timer = 0;

    root.querySelectorAll('.dt-arch li > a').forEach(a => {
      a.querySelector('b').insertAdjacentHTML('beforeend', icon('out'));
      a.insertAdjacentHTML('beforeend', '<span class="dt-sr"> opens in a new tab</span>');
    });

    const looks = tabs.map((tab, i) => createLook(document.getElementById(tab.getAttribute('aria-controls')), {
      prev: names[wrap(i - 1)],
      next: names[wrap(i + 1)],
      swipe: by => go(now + by),
      step: by => {
        go(now + by);
        const { el, title } = looks[now];
        title.tabIndex = -1;
        title.focus({ preventScroll: true });
        if (el.getBoundingClientRect().top < 0) {
          el.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
        }
      }
    }));

    function putAway(look) {
      look.el.hidden = true;
      look.el.inert = false;
      look.el.classList.remove('is-leaving');
      look.leave();
    }

    function go(i) {
      i = wrap(i);
      if (i === now) return;
      const from = looks[now];
      const to = looks[i];
      now = i;
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });

      clearTimeout(timer);
      looks.forEach(l => { if (l !== from) putAway(l); });
      to.el.hidden = false;
      to.enter();
      if (near) to.dress();
      if (calm.matches) {
        putAway(from);
      } else {
        from.el.inert = true;
        from.el.classList.add('is-leaving');
        timer = setTimeout(putAway, 520, from);
      }

      setTimeout(() => { new Image().src = looks[wrap(i + 1)].main.src; }, 500);
    }

    tabs.forEach((tab, i) => tab.addEventListener('click', () => go(i)));

    root.querySelector('.dt-band').addEventListener('keydown', e => {
      const to = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      go(to);
      tabs[now].focus();
    });

    looks[0].enter();
    root.classList.add('is-live');

    const watch = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return;
      watch.disconnect();
      near = true;
      looks[now].dress();
    }, { rootMargin: '600px 0px' });
    watch.observe(root);
  }

  function boot() {
    const root = document.getElementById('details');
    if (root && !root.classList.contains('is-live')) start(root);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
