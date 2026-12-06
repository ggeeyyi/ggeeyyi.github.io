/* R5 · illustrative content the recording does not hold: what each adversary play does (one line each), and the
   names of the records the proposal asks for. Ids and counts are the recording's. */
window.NG = window.NG || {}; NG.data = NG.data || {};
NG.data.r5 = {
  plays: {
    'adv-cornercut': 'fires past wall corners, where a grid cell and the exact segment differ',
    'adv-corpse-wall': 'trades units in a doorway to see whether the dead still block it',
    'adv-second-rush': 'sends a second wave inside the mortar’s flight time',
    'adv-prism-fence': 'holds a line of prisms and fights only through them',
    'adv-fog-bait': 'shows one unit at the edge of the vision radius to draw fire',
    'adv-mix-07': 'a random mix of the registered strategies',
    'adv-shove-line': 'pushes a line of Wardens with mortar hits',
    'adv-pile-up': 'piles every unit onto one node',
    'adv-mix-12': 'a random mix of the registered strategies'
  },
  proposed: {
    plan: 'boundary/plan.json: looks, z, alpha, delta, nMax, family, and amendments [{id, time, seen, what}] with their impact {kept, rerun, groups}. Today the plan and its amendments are prose in PROBE_PLAN.md and RUNS.md.',
    looks: 'boundary/results/looks.jsonl: the rows of cells.jsonl at every look (plus look, time). Today cells.jsonl holds only the last state, so bars cannot fill and a cell’s looks cannot be compared.',
    locks: 'A schema for combinedCheck, adversarialRounds and appearanceIndependence in boundary.json (tries, screening, rounds, plays, what was raised) and for the visibility play-test. Today the gate only checks that the keys exist.'
  }
};
