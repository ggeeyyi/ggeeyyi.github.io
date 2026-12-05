/* R5 · illustrative content the recording does not hold: what each adversary play does (one line each), and the
   names of the records the proposal asks for. Ids and counts are the recording's. */
window.NG = window.NG || {}; NG.data = NG.data || {};
NG.data.r5 = {
  plays: {
    'adv-corner-cross-up': 'hops over a cornered fighter, where the fixed parabola and the arc under gravity come down on different sides',
    'adv-ember-wall': 'keeps an ember on the stage at all times and walks in behind it',
    'adv-wake-up-jab': 'jabs in the first tick after a wake-up ends',
    'adv-short-hop-bait': 'hops at the edge of a sweep’s reach to draw the sweep out',
    'adv-guard-flip': 'changes the height of its guard inside a block-stun',
    'adv-mix-05': 'a random mix of the registered strategies'
  },
  proposed: {
    plan: 'boundary/plan.json: looks, z, alpha, delta, nMax, family, and amendments [{id, time, seen, what}] with their impact {kept, rerun, groups}. Today the plan and its amendments are prose in PROBE_PLAN.md and RUNS.md.',
    looks: 'boundary/results/looks.jsonl: the rows of cells.jsonl at every look (plus look, time). Today cells.jsonl holds only the last state, so bars cannot fill and a cell’s looks cannot be compared.',
    locks: 'A schema for combinedCheck, adversarialRounds and appearanceIndependence in boundary.json (tries, screening, rounds, plays, what was raised) and for the visibility play-test. Today the gate only checks that the keys exist.'
  }
};
