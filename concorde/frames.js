(() => {
  'use strict';

  const path = (id, side) => `assets/wire/${id}-${side}.webp`;
  const bound = (v) => Math.min(100, Math.max(0, v));
  const easeOut = (t) => 1 - (1 - t) ** 3;
  // Rests on the bare lines for a moment, then crosses at an even pace.
  const firstLight = (t) => (t < 0.12 ? 0 : (1 - Math.cos((Math.PI * (t - 0.12)) / 0.88)) / 2);

  const init = () => {
    const root = document.getElementById('frames');
    if (!root || root.dataset.ready) return;
    root.dataset.ready = 'true';

    const one = (selector) => root.querySelector(selector);
    const all = (selector) => [...root.querySelectorAll(selector)];

    const stage = one('.fr-stage');
    const range = one('.fr-range');
    const ends = all('.fr-ends button');
    const notes = all('.fr-words');
    const picks = all('.fr-pick input');
    const enlarge = one('.fr-open');
    const enlargeSide = one('.fr-open .fr-vh');
    const play = one('.fr-play');
    const clock = one('.fr-clock');
    const status = one('.fr-status');
    const wireAlt = one('.fr-wire').alt;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    let frame = picks[0];
    frame.checked = true;
    const rest = () => Number(frame.dataset.rest);
    const time = () => frame.parentElement.querySelector('.fr-time').textContent;

    let shown = one('.fr-pair');
    const pairs = new Map([[shown.dataset.id, shown]]);
    frame.dataset.alt = one('.fr-final').alt;

    let x = rest(); // where the line is, in percent from the left
    let goal = x; // where it is heading
    let raf = 0;
    let fresh = !calm.matches; // the opening reveal is still to come
    let hold = null;
    let fade = null;
    let turn = 0;

    /* The line */

    const paint = (v) => {
      x = v;
      stage.style.setProperty('--x', `${v.toFixed(3)}%`);
      stage.classList.toggle('is-end', v <= 0 || v >= 100);
    };

    // The 4K link opens whichever side fills the picture.
    const aim = () => {
      const side = goal === 0 ? 'wire' : 'final';
      const href = path(frame.value, side);
      if (enlarge.getAttribute('href') === href) return;
      enlarge.setAttribute('href', href);
      enlargeSide.textContent = side === 'wire' ? ', wireframe' : ', finished frame';
    };

    const settle = (v) => {
      goal = v;
      const n = Math.round(v);
      range.value = String(n);
      range.setAttribute('aria-valuetext', `${n}% finished, ${100 - n}% wireframe`);
      ends.forEach((button) => button.setAttribute('aria-pressed', String(v === Number(button.dataset.to))));
      aim();
    };

    const halt = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      stage.classList.remove('is-sweeping');
    };

    const glide = (to, ms, ease = easeOut) => {
      halt();
      settle(to);
      if (calm.matches || !ms) {
        paint(to);
        return;
      }
      const from = x;
      let start = null;
      const step = (now) => {
        if (start === null) start = now;
        const t = Math.min(1, (now - start) / ms);
        if (t < 1) {
          paint(from + (to - from) * ease(t));
          raf = requestAnimationFrame(step);
        } else {
          paint(to);
          halt();
        }
      };
      raf = requestAnimationFrame(step);
    };

    // Stays under a moving hand or a held arrow key.
    const follow = (to) => {
      settle(to);
      if (calm.matches) {
        paint(to);
        return;
      }
      if (raf) return;
      const step = () => {
        const gap = goal - x;
        if (Math.abs(gap) < 0.03) {
          paint(goal);
          raf = 0;
          return;
        }
        paint(x + gap * 0.4);
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    // Any deliberate input ends the opening reveal for good.
    const take = () => {
      fresh = false;
      stage.classList.remove('is-waiting');
      halt();
    };

    /* Pointer, touch and keys */

    const spot = (e) => bound(((e.clientX - hold.left) / hold.width) * 100 - hold.slip);

    const grab = (e) => {
      take();
      hold.live = true;
      stage.classList.add('is-held', 'is-by-hand');
      try {
        stage.setPointerCapture(e.pointerId);
      } catch {
        // The pointer has already left.
      }
      range.focus({ preventScroll: true });
    };

    stage.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      const { left, width } = stage.getBoundingClientRect();
      const point = ((e.clientX - left) / width) * 100;
      const near = (Math.abs(point - x) * width) / 100 < 44;
      hold = { id: e.pointerId, left, width, from: e.clientX, slip: near ? point - x : 0, live: false };
      if (e.pointerType === 'touch') return; // a finger may only be scrolling past
      grab(e);
      follow(spot(e));
    });

    stage.addEventListener('pointermove', (e) => {
      if (!hold || e.pointerId !== hold.id) return;
      if (!hold.live) {
        if (Math.abs(e.clientX - hold.from) < 6) return;
        grab(e);
      }
      follow(spot(e));
    });

    const release = (e) => {
      if (!hold || e.pointerId !== hold.id) return;
      const point = spot(e);
      const { live } = hold;
      hold = null;
      stage.classList.remove('is-held');
      if (live) {
        if (goal < 2.5) glide(0, 260);
        else if (goal > 97.5) glide(100, 260);
      } else if (e.type === 'pointerup') {
        take();
        glide(point, 460);
      }
    };

    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
    stage.addEventListener('mousedown', (e) => e.preventDefault()); // keeps focus on the slider

    range.addEventListener('input', () => {
      const to = Number(range.value);
      take();
      follow(to);
    });

    // The focus ring belongs to the keyboard, so it waits for the first key.
    ['keydown', 'blur'].forEach((type) => {
      range.addEventListener(type, () => stage.classList.remove('is-by-hand'));
    });

    ends.forEach((button) => {
      button.addEventListener('click', () => {
        take();
        glide(Number(button.dataset.to), 900);
      });
    });

    /* The four frames */

    const pairFor = (pick) => {
      const id = pick.value;
      if (!pairs.has(id)) {
        const pair = document.createElement('div');
        pair.className = 'fr-pair';
        pair.dataset.id = id;
        for (const side of ['final', 'wire']) {
          const img = new Image(3840, 2160);
          img.className = `fr-${side}`;
          img.alt = side === 'wire' ? wireAlt : pick.dataset.alt;
          img.decoding = 'async';
          img.draggable = false;
          img.src = path(id, side);
          pair.append(img);
        }
        pairs.set(id, pair);
      }
      const pair = pairs.get(id);
      for (const img of pair.children) img.loading = 'eager';
      return pair;
    };

    const ready = (pair) =>
      Promise.all(
        [...pair.children].map(async (img) => {
          if (!img.complete) {
            await new Promise((resolve, reject) => {
              img.addEventListener('load', resolve, { once: true });
              img.addEventListener('error', reject, { once: true });
            });
          }
          if (!img.naturalWidth) throw new Error('Picture unavailable');
          await img.decode().catch(() => {});
        })
      );

    const caption = () => {
      notes.forEach((note) => note.classList.toggle('is-on', note.dataset.note === frame.value));
      clock.textContent = time();
      status.textContent = '';
      aim();
    };

    const bring = (pair) => {
      root.classList.remove('is-loading');
      pair.classList.remove('is-leaving');
      // A full wireframe or a full picture stays that way from frame to frame.
      if (!hold) glide(goal === 0 || goal === 100 ? goal : rest(), 900);
      if (pair === shown) return;

      if (fade) fade.finish();
      const old = shown;
      shown = pair;
      range.before(pair);
      if (calm.matches) {
        old.remove();
        return;
      }
      fade = pair.animate({ opacity: [0, 1] }, { duration: 700, easing: 'ease-in-out' });
      fade.onfinish = () => {
        if (old !== shown) old.remove();
      };
    };

    const choose = (pick) => {
      const mine = ++turn;
      take();
      frame = pick;
      caption();
      root.classList.add('is-loading');
      shown.classList.add('is-leaving');

      const pair = pairFor(pick);
      ready(pair).then(
        () => {
          if (mine === turn) bring(pair);
        },
        () => {
          pairs.delete(pick.value);
          if (mine !== turn) return;
          frame = picks.find((p) => p.value === shown.dataset.id);
          frame.checked = true;
          caption();
          root.classList.remove('is-loading');
          shown.classList.remove('is-leaving');
          status.textContent = 'That frame did not load.';
        }
      );
    };

    picks.forEach((pick) => {
      pick.addEventListener('change', () => {
        if (pick.checked) choose(pick);
      });
      pick.addEventListener('pointerenter', () => pairFor(pick), { once: true });
    });

    /* 4K and film */

    enlarge.addEventListener('click', (e) => {
      if (typeof window.openStill !== 'function') return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const title = notes.find((note) => note.dataset.note === frame.value).querySelector('h3').textContent;
      window.openStill(enlarge.getAttribute('href'), `${title}, ${goal === 0 ? 'wireframe' : time()}`);
    });

    play.addEventListener('click', () => {
      if (typeof window.playFilm === 'function') window.playFilm(Number(frame.dataset.at));
    });

    /* The opening reveal, once, when the picture is in view and both sides are loaded */

    let inSight = false;
    let loaded = false;

    const begin = () => {
      if (!inSight || !loaded) return;
      watch.disconnect();
      const thrifty = navigator.connection && navigator.connection.saveData;
      if (window.innerWidth >= 900 && !thrifty) picks.forEach(pairFor);
      if (!fresh) return;
      take();
      glide(rest(), 4800, firstLight);
      stage.classList.add('is-sweeping');
    };

    const watch = new IntersectionObserver(
      (entries) => {
        const { intersectionRatio, intersectionRect, rootBounds } = entries[entries.length - 1];
        const fillsWindow = !!rootBounds && intersectionRect.height > rootBounds.height * 0.6;
        inSight = intersectionRatio > 0.5 || fillsWindow;
        begin();
      },
      { threshold: [0.2, 0.4, 0.55] }
    );

    if (fresh) {
      stage.classList.add('is-waiting');
      paint(0);
    }
    watch.observe(stage);
    ready(shown).then(
      () => {
        loaded = true;
        begin();
      },
      () => {
        if (!fresh) return;
        take();
        glide(rest(), 0);
      }
    );
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
