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
  truth: { is: 'The design document is the specification', gaps: 'what it leaves open the lead decides, and files as an open question', questions: 9 },
  /* DEV_SPEC.md section 3; § is the section of the design document an item comes from */
  scope: [
    { k: 'rules', items: [['energy from held nodes', '§2'], ['spawn queue', '§2'], ['beams, refracted at prisms', '§4'], ['mortar shells: flight, splash, knockback', '§4'],
      ['a shield that blocks an arc', '§4'], ['movement and collision', '§5'], ['fog of war', '§7'], ['win: the Core, or more nodes at time-out', '§1']] },
    { k: 'units', items: [['Lancer', '§3'], ['Mortar', '§3'], ['Warden', '§3']] },
    { k: 'computer', items: [['baseline-easy', '§8'], ['baseline-hard', '§8']] },
    { k: 'arena', items: [['one arena, 48 × 32 m', '§6'], ['walls', '§6'], ['high ground', '§6'], ['prisms', '§6']] },
    { k: 'not doing', out: true, items: [['multiplayer'], ['campaign'], ['other arenas'], ['art and sound']] }],
  version: { value: 'v1', says: 'the document’s own version' },
  cleanRoom: {
    forbidden: ['other projects on this machine', 'other sessions’ records'],
    game: 'files, data and code of an existing game: none named, the game is original',
    screened: ['shell', 'fetch', 'search', 'file tools'],
    causes: { other_project: 'another project’s directory' } },
  /* where source class C changes a milestone */
  adds: { s01: 'scope from the document', r1: 'open questions', r2: 'missing numbers assumed', r4: 'expectations from the document', r5: 'reference levels inferred', r6: 'questions for the author' }
};
