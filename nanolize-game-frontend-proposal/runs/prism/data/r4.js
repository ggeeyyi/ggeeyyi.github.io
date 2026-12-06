/* r4 · Verification before the freeze: the illustrative content the panel needs and the recording does not hold.
   Ids, rounds and who re-tested what agree with the recording (tools/gen_dryrun.py). */
NG.data.r4 = {
  /* what each session was asked: its part of the round's task file */
  tasks: {
    'role-0001': 'List every mechanism of the design document and write expectations for each, without the code.',
    'role-0002': 'List the rule-relevant elements and their levels, without the lead’s element list.',
    'role-0003': 'Write three strategies of your own that would exploit a coarse level.',
    'role-0004': 'Play both difficulties on the built page with the play kit; report what differs from it.',
    'role-0005': 'Play the Warden and the spawn queue to their limits; report what differs from the play kit.',
    'role-0006': 'Read the kernel against the cards for economy, vision and abilities; list every mismatch.',
    'role-0007': 'Play mortar and knockback matches; re-test P1-1, P1-2 and P1-3.',
    'role-0008': 'Audit the level switches and the spawn queue against their cards; re-test P1-4 and P1-5.',
    'role-0009': 'Play to the time-out on both difficulties; re-test P2-1.',
    'role-0010': 'Play the movement checks of the play kit: turning, collision, walls.',
    'role-0011': 'Audit walls and vision against their cards; re-test P2-2 and P2-3.',
    'role-0012': 'Play the node and Core endgames; re-test P2-1 and P3-1.',
    'role-0013': 'Audit beam and wall geometry against the combat cards.',
    'role-0014': 'Play full matches on both difficulties, menus included.',
    'role-0015': 'Audit the whole kernel once more against all nine cards; re-test P4-1.',
    'role-0016': 'Audit the whole kernel once more against all nine cards; re-test P4-1.',
    'role-0017': 'Write the missing expectations for R-059: a time-out with equal nodes.',
    'role-0018': 'Play the prism arena and the pause menu; re-test P5-1.',
    'role-0019': 'Play full matches on both difficulties; report anything new.',
    'role-0020': 'Audit the data files against the cards.',
    'role-0021': 'After the fix of the refracted beam: play the prism arena on both difficulties.',
    'role-0022': 'After the fix of the refracted beam: audit R-045 and the code around prisms and walls.'
  },
  /* what a session that found no issue handed back, in two or three words */
  handed: { 'role-0001': 'mechanism list', 'role-0002': 'element list', 'role-0003': '3 strategies', 'role-0017': '3 expectations for R-059' },
  /* the regression test the lead added with each fix (rounds/N.json: regression) */
  regression: {
    'P1-1': 'test/regress/p1-1.test.js', 'P1-2': 'test/regress/p1-2.test.js', 'P1-3': 'test/regress/p1-3.test.js', 'P1-4': 'test/regress/p1-4.test.js',
    'P1-5': 'test/regress/p1-5.test.js', 'P1-7': 'test/regress/p1-7.test.js', 'P2-1': 'test/regress/p2-1.test.js', 'P2-2': 'test/regress/p2-2.test.js',
    'P2-3': 'test/regress/p2-3.test.js', 'P2-4': 'test/regress/p2-4.test.js', 'P3-1': 'test/regress/p3-1.test.js', 'P4-1': 'test/regress/p4-1.test.js',
    'P4-2': 'test/regress/p4-2.test.js', 'P5-1': 'test/regress/p5-1.test.js', 'P6-1': 'test/regress/p6-1.test.js'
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
