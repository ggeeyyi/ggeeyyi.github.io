/* Keep optional studies reachable from the film, the archive and old bookmarks. */
(() => {
 'use strict';
 const reveal = target => {
  const box = target?.closest('details.replay');
  if (box) box.open = true;
 };
 const targets = {camera:'launch-viewer',sound:'sound-study',dsky:'dsky',landing:'landing-study'};
 for (const [event,id] of Object.entries(targets)) {
  window.addEventListener('apollo:'+event,()=>reveal(document.getElementById(id)),true);
 }
 document.addEventListener('click', event => {
  const link = event.target.closest('a[data-record]');
  if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  window.dispatchEvent(new CustomEvent('apollo:archive',{detail:{img:link.dataset.record}}));
 });
 const openAnchor = () => {
  const target = document.getElementById(location.hash.slice(1));
  if (!target?.closest('details.replay')) return;
  reveal(target);
  requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}));
 };
 addEventListener('hashchange',openAnchor);
 openAnchor();
})();
