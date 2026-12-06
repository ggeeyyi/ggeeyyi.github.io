/* r1 on screen: the rulebook. At R1 the game exists only as words, so what stands for it is its rule cards, to be
   read: every rule's statement, how far it has come, the parts of the game that read it (book.js). No game here. */
(function () {
  'use strict';
  const NG = window.NG, h = NG.h;
  NG.gameView('r1', { render(root, v, ctx) { const st = ctx.state;
    if (ctx.first) { const box = h('div.gv-r1-book'); root.append(h('div.ng-sub', [h('span.ng-label', 'On screen · the game in words: its rulebook')]), box); st.book = NG.book(box); }
    st.book.show(v);
  } });
})();
