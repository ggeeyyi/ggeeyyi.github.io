// One outline of Concorde 001 for every small aircraft on the page. Load with defer, after the page scripts.
(() => {
  'use strict';

  // Plan view, nose right, 44 x 20. Absolute commands and "x y" pairs only, so place() can scale it.
  const OGEE = 'M44 10C41 9.6 38.6 9 35 8.95L30.5 8.9C27.5 8.5 24.2 7.5 20 5.8C16.4 4.35 13.4 2.6 9.9 .55C9.2 .15 8.4 0 7.6 0L7.4 8.9C5 9.1 2.4 9.6 0 10C2.4 10.4 5 10.9 7.4 11.1L7.6 20C8.4 20 9.2 19.85 9.9 19.45C13.4 17.4 16.4 15.65 20 14.2C24.2 12.5 27.5 11.5 30.5 11.1L35 11.05C38.6 11 41 10.4 44 10Z';

  // Scale by k, with the point (cx, 10) on the centreline moved to the origin.
  const place = (k, cx) => OGEE.replace(/([\d.]+) ([\d.]+)/g,
    (_, x, y) => `${((x - cx) * k).toFixed(2)} ${((y - 10) * k).toFixed(2)}`);
  const draw = (selector, d) => document.querySelector(selector)?.setAttribute('d', d);

  draw('#fly path', OGEE);
  draw('#open-airframe path', OGEE); document.querySelector('#open-airframe svg')?.setAttribute('viewBox','0 0 44 20');
  draw('#flight [data-plane]', place(.5, 19));   // The engine still sets position and heading.
  draw('#cf-chart-jet path', place(1.07, 22));

  // The wingtip lights follow the Totality chapter, however the viewer reaches it.
  const flight = document.getElementById('flight');
  const totality = flight?.querySelector('[data-phases] [data-key="g-s1"]');
  if (!totality) return;
  const sync = () => flight.classList.toggle('in-shadow', totality.hasAttribute('aria-current'));
  new MutationObserver(sync).observe(totality, { attributes: true, attributeFilter: ['aria-current'] });
  sync();
})();
document.querySelectorAll('[data-bead]').forEach(b=>b.addEventListener('click',()=>window.openStill('assets/refs/full-'+b.dataset.bead+'.webp', 'Baily’s beads · '+b.innerText+' · 4K film frame')));
