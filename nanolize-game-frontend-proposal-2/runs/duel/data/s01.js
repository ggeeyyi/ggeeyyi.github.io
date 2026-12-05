/* s01: the run passport's own words. Illustrative; in a real run they are read from .nanogame/config.json,
   .nanogame/guard.json, docs/DECISIONS.md (first entry) and DEV_SPEC.md (sections 2 and 3, by its fixed labels).
   `from` names the commit of Stage 01 (by the beginning of its subject) that brings each part. */
window.NG.data.s01 = {
  from: { init: 'nanogame: initialize', card: 'task card:', clean: 'clean room:' },
  /* the fork: how source=auto decides */
  classes: [
    { id: 'A', name: 'code', when: 'an official open-source original that builds here' },
    { id: 'B', name: 'public material', when: 'an existing game, known only from what is public' },
    { id: 'C', name: 'design document', when: 'a design document was given' }],
  chosen: 'C', by: 'the lead', how: 'source=auto',
  reason: 'A design document was given; there is no original to build or to look up.',
  truth: { is: 'The design document is the specification', gaps: 'what it leaves open the lead decides, and files as an open question', questions: 6 },
  /* DEV_SPEC.md section 3; § is the section of the design document an item comes from */
  scope: [
    { k: 'rules', items: [['one round of 45 s: a knock-out, or the time-out', '§1'], ['jab, sweep, lunge: frame data', '§3'], ['the hop', '§3'],
      ['hits, stun, knockdown and wake-up', '§4'], ['pushback', '§4'], ['a high and a low guard', '§5'], ['walking and facing', '§6'], ['the ember, one per fighter', '§7']] },
    { k: 'fighters', items: [['one fighter, the same on both sides', '§2']] },
    { k: 'computer', items: [['baseline-easy', '§1'], ['baseline-hard', '§1']] },
    { k: 'stage', items: [['one stage, 16 m wide', '§8'], ['a wall at each edge', '§8']] },
    { k: 'not doing', out: true, items: [['two players'], ['a match of several rounds'], ['other fighters'], ['art and sound']] }],
  version: { value: 'v1', says: 'the document’s own version' },
  cleanRoom: {
    forbidden: ['other projects on this machine', 'other sessions’ records'],
    game: 'files, data and code of an existing game: none named, the game is original',
    screened: ['shell', 'fetch', 'search', 'file tools'],
    causes: { other_project: 'another project’s directory' } },
  /* where source class C changes a milestone */
  adds: { s01: 'scope from the document', r1: 'open questions', r2: 'missing numbers assumed', r4: 'expectations from the document', r5: 'reference levels inferred', r6: 'questions for the author' }
};
