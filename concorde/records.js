/* Sources. Eight pictures from 1973, each beside the film's version of the moment.
   Play buttons use data-time, which app.js already handles. */
(() => {
  'use strict';

  const root = document.getElementById('sources');
  const strip = root && root.querySelector('.cr-strip');
  if (!strip) return;

  const tabs = [...strip.querySelectorAll('[role="tab"]')];
  const pairs = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const count = root.querySelector('.cr-step [role="status"]');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const loop = '<svg class="cr-loop" viewBox="0 0 120 92" aria-hidden="true" focusable="false"><path pathLength="1" d="M15 3.500C46 1 84 2.200 108 4.500c7 .8 8.800 4 9 11 .6 21 .4 43-1 62-.5 7-3 10-10 10.600C76 90.500 42 90 13 88 5.500 87.500 3 84 2.700 77 2 56 2.300 34 4 15 4.700 8 8 5.200 15 5c10-.6 20-.2 30 1.500"/></svg>';
  let now = 0;

  /* Pictures in a hidden pair are lazy. Fetch them as soon as someone reaches for the frame. */
  const warm = i => pairs[i].querySelectorAll('img').forEach(img => { img.loading = 'eager'; });

  function select(i) {
    now = (i + tabs.length) % tabs.length;
    tabs.forEach((tab, k) => {
      const on = k === now;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      pairs[k].hidden = !on;
    });
    count.textContent = `${now + 1} of ${tabs.length}`;
    if (!(navigator.connection && navigator.connection.saveData)) warm((now + 1) % tabs.length);
  }

  tabs.forEach((tab, i) => {
    tab.firstElementChild.insertAdjacentHTML('beforeend', loop);
    tab.addEventListener('pointerenter', () => warm(i));
    tab.addEventListener('click', () => select(i));
  });

  strip.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const to = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    select(to);
    tabs[now].focus();
  });

  root.querySelectorAll('.cr-step button').forEach((button, k) => {
    button.addEventListener('click', () => select(now + (k ? 1 : -1)));
  });

  /* Open a pair from anywhere, by 0-based index: showArchivePair(3).
     Returns false, and changes nothing, when there is no such pair. */
  window.showArchivePair = index => {
    const i = Number(index);
    if (!Number.isInteger(i) || !tabs[i]) return false;
    select(i);
    const { top, bottom } = strip.getBoundingClientRect();
    if (top < 90 || bottom > window.innerHeight * .6) {
      strip.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    }
    return true;
  };

  /* The same from markup: <a href="#sources" data-archive-pair="3">, or a button. */
  document.addEventListener('click', e => {
    const from = e.target.closest('[data-archive-pair]');
    if (!from || !window.showArchivePair(from.dataset.archivePair)) return;
    e.preventDefault();
    tabs[now].focus({ preventScroll: true });
  });
})();
