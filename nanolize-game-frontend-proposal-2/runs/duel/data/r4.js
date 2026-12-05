/* r4 · Verification before the freeze: the illustrative content the panel needs and the recording does not hold.
   Ids, rounds and who re-tested what agree with the recording (tools/gen_run.py, games/duel.py). */
NG.data.r4 = {
  /* what each session was asked: its part of the round's task file */
  tasks: {
    'role-0001': 'List every mechanism of the design document and write expectations for each, without the code.',
    'role-0002': 'List the rule-relevant elements and their levels, without the lead’s element list.',
    'role-0003': 'Write three strategies of your own that would exploit a coarse level.',
    'role-0004': 'Play both difficulties on the built page with the play kit; report what differs from it.',
    'role-0005': 'Play the hop and the ember to their limits; report what differs from the play kit.',
    'role-0006': 'Read the kernel and the page against the cards for round, moves and hits; list every mismatch.',
    'role-0007': 'Play guard and knockdown rounds; re-test P1-1, P1-2 and P1-3.',
    'role-0008': 'Audit guard, ember and the level switches against their cards.',
    'role-0009': 'Play rounds to the time-out on both difficulties; re-test P2-2.',
    'role-0010': 'Audit the end of the round and the ember against their cards; re-test P2-1.',
    'role-0011': 'Play corner and wake-up situations; re-test P3-1.',
    'role-0012': 'Audit movement, the stage and what the page draws against the cards.',
    'role-0013': 'Play full rounds on both difficulties; re-test P4-1.',
    'role-0014': 'Audit the whole kernel once more against all seven cards.'
  },
  /* what a session that found no issue handed back, in two or three words */
  handed: { 'role-0001': 'mechanism list', 'role-0002': 'element list', 'role-0003': '3 strategies' },
  /* the regression test the lead added with each fix (rounds/N.json: regression) */
  regression: {
    'P1-1': 'test/regress/p1-1.test.js', 'P1-2': 'test/regress/p1-2.test.js', 'P1-3': 'test/regress/p1-3.test.js', 'P2-1': 'test/regress/p2-1.test.js',
    'P2-2': 'test/regress/p2-2.test.js', 'P3-1': 'test/regress/p3-1.test.js', 'P4-1': 'test/regress/p4-1.test.js'
  },
  triage: { impl: 'implementation fault', data: 'data fault', expectation: 'expectation fault', unverifiable: 'cannot verify' },
  /* the six conditions of the freeze threshold (HARNESS 6.5) and who vouches for each */
  threshold: [
    { id: 'pass', by: 'gate', label: 'P0 and P1 expectations pass' },
    { id: 'cover', by: 'gate', also: 'ledger', label: 'Every rule has a check',
      note: 'The gate counts rule ids. That the task card’s scope, every entity, key and checklist line is covered stands in the ledger alone.' },
    { id: 'clean', by: 'gate', label: 'Two clean rounds in a row' },
    { id: 'elements', by: 'ledger', label: 'Independent element list compared', session: 'role-0002' },
    { id: 'strategies', by: 'ledger', label: 'Exploit strategies checked, pairing matrix final', session: 'role-0003' },
    { id: 'calibrated', by: 'ledger', label: 'Coarse levels calibrated on this kernel' }
  ],
  /* who sees what: roles/roles.json of nanogame. r read · w write · p a part of it (note) · n not there */
  sight: {
    cols: ['lead', 'verifier', 'player', 'auditor', 'adversary'],
    notes: ['checklists only', 'SOURCES.md only'],
    rows: [
      { part: 'DEV_SPEC.md, ENV.md', cells: 'rrrrr' },
      { part: 'harness/', cells: 'rrprr', note: { player: 1 } },
      { part: 'spec/', say: 'the design document', cells: 'rrnrn' },
      { part: 'rules/', say: 'the rule cards', cells: 'rrnrr', why: 'the player knows the game only by playing' },
      { part: 'data/', cells: 'rrnrn' },
      { part: 'src/', say: 'kernel and page code', cells: 'rnnrn', why: 'only the auditor reads code' },
      { part: 'dist/game.html', say: 'the built page', cells: 'rnrnn', why: 'the player has the page and nothing behind it' },
      { part: 'verify/expectations/', cells: 'rrnnn', why: 'the auditor judges the code without them' },
      { part: 'verify/API.md', cells: 'rrnnr' },
      { part: 'verify/play-kit/', cells: 'rnrnn' },
      { part: 'verify/inbox/', say: 'its own session', cells: 'rwwww', why: 'the one place a session writes' },
      { part: 'verify/inbox/', say: 'other sessions', cells: 'rnnnn', why: 'no session sees another’s findings' },
      { part: 'boundary/', say: 'elements, levels, boundary', cells: 'rnnnr', why: 'the adversary attacks the boundary in R5' },
      { part: 'boundary/policies/', cells: 'rnnnn' },
      { part: 'docs/', say: 'the ledgers', cells: 'rpnpn', note: { verifier: 2, auditor: 2 } },
      { part: '.nanogame/', say: 'the logs', cells: 'rnnnn', why: 'written by the mechanism, not by the lead' }
    ]
  }
};
