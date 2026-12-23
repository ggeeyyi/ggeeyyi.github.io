/* Look closer. "See side by side" opens the matching pair in Sources.
   The link's own jump to #sources runs first, so showArchivePair has the last word
   on scroll and focus. Without that function the link still reaches the section. */
(() => {
  'use strict';

  const root = document.getElementById('details');
  if (!root) return;

  root.addEventListener('click', e => {
    const link = e.target.closest('.dt-pair');
    if (!link) return;
    setTimeout(() => {
      if (typeof window.showArchivePair === 'function') window.showArchivePair(Number(link.dataset.dtPair));
    });
  });
})();
