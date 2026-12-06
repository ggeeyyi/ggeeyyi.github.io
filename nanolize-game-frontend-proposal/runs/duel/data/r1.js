/* r1: what the provenance weave needs and the recording does not hold. Illustrative, and in step with the recording:
   44 rules on 7 cards (ids, categories and the elements each rule reads are the recording's; the numbers are those
   the game's own page cites), 12 elements, the story of gate r1 (R-044 was tagged [ASSUME] and no open question
   stood for it until the commit "open question Q-06 …").
   In a real run this is rules/index.jsonl, boundary/elements.json and docs/OPEN_QUESTIONS.md (the first two proposed). */
(function () {
  'use strict';
  /* a rule: [statement as its card holds it, the sections of the design document it cites, confidence, other tags] */
  const H = 'high', M = 'medium', L = 'low';
  const RULES = {
    // rules/round.md
    'R-001': ['The game steps 60 times a second: one step is a tick.', ['1.1'], H],
    'R-002': ['A round lasts 45 s: 2,700 ticks.', ['1.1'], H, 'CALC'],
    'R-003': ['Each fighter starts the round with 100 health.', ['2.2'], H],
    'R-004': ['A fighter whose health reaches 0 loses the round at once.', ['1.2'], H],
    'R-005': ['At time-out the fighter with more health wins.', ['1.3'], H],
    'R-006': ['Equal health at time-out: a draw.', ['1.3'], H],
    // rules/moves.md
    'R-007': ['Jab: 5 ticks of start-up, 3 active, 9 of recovery.', ['3.1'], H],
    'R-008': ['Jab: 6 damage, reach 1.1 m, hits high.', ['3.2'], H],
    'R-009': ['Sweep: 9 ticks of start-up, 4 active, 18 of recovery.', ['3.1'], H],
    'R-010': ['Sweep: 10 damage, reach 1.4 m, hits low.', ['3.3'], H],
    'R-011': ['Lunge: 14 ticks of start-up, 5 active, 24 of recovery.', ['3.1'], H],
    'R-012': ['Lunge: 16 damage, reach 2.4 m, hits mid.', ['3.4'], H],
    'R-013': ['A lunge carries the fighter 1.2 m forward, in equal steps over its 5 active frames.', ['3.4'], L, 'ASSUME'],
    'R-014': ['A fighter is always in one state: stand, crouch, walk, a move, guard, stun, down, wake-up or in the air.', ['2.3'], H],
    'R-015': ['A move runs through start-up, active frames and recovery; nothing else starts before it ends.', ['3.1'], H],
    'R-016': ['A command given in the last 6 ticks of a recovery is kept and starts on the first free tick.', ['3.6'], L, 'ASSUME'],
    // rules/hits.md
    'R-017': ['A hit lands when an attack’s hit box overlaps the other fighter’s hurt box.', ['4.1'], H],
    'R-018': ['Hit-stun after a jab: 14 ticks.', ['4.2'], H],
    'R-019': ['Hit-stun after a lunge or an ember: 20 ticks.', ['4.2'], H],
    'R-020': ['A sweep that hits knocks down: 40 ticks on the ground.', ['4.3'], H],
    'R-021': ['Then 30 ticks of wake-up; nothing hits a fighter that is down or waking up.', ['4.3'], H],
    'R-022': ['A hit pushes the struck fighter back 0.5 m.', ['4.4'], H],
    'R-023': ['A push is a slide that friction slows tick by tick, not a jump.', ['4.4'], M],
    'R-024': ['Two attacks that connect in the same tick both land.', [], L, 'ASSUME'],
    // rules/guard.md
    'R-025': ['Guard is held; no damage passes a guard that stops the hit.', ['5.1'], H],
    'R-026': ['A high guard stops high and mid hits.', ['5.1'], H],
    'R-027': ['A low guard stops low and mid hits.', ['5.1'], H],
    'R-028': ['A stopped hit leaves 10 ticks of block-stun.', ['5.2'], H],
    'R-029': ['A block pushes the guarding fighter back 0.8 m.', ['4.4'], H],
    // rules/movement.md
    'R-030': ['A fighter walks forward at 3.0 m/s.', ['6.1'], H],
    'R-031': ['A fighter walks back at 2.2 m/s.', ['6.1'], H],
    'R-032': ['Hop: 4 ticks of start-up, then 0.6 s (36 ticks) in the air, apex 1.6 m, 2.4 m forward.', ['3.5'], H, 'CALC'],
    'R-033': ['A hop ends with 6 ticks of landing recovery.', ['3.5'], H],
    'R-034': ['A fighter in the air passes over low hits and embers.', ['3.5'], H],
    'R-035': ['The body is 0.8 m wide and 1.8 m tall standing, 1.1 m crouching.', ['2.1'], H],
    'R-036': ['A fighter faces the opponent; after a cross-over it turns when its recovery ends.', ['6.2'], L, 'ASSUME'],
    // rules/ember.md
    'R-037': ['Ember: 16 ticks of start-up, 22 of recovery.', ['7.1'], H],
    'R-038': ['An ember does 8 damage and flies 7 m/s at chest height.', ['7.2'], H],
    'R-039': ['An ember hits mid.', ['7.2'], H],
    'R-040': ['One ember per fighter on the stage: the next throw waits until it is gone.', ['7.3'], H],
    // rules/stage.md
    'R-041': ['The stage is 16 m wide; the ground is at height 0.', ['8.1'], H],
    'R-042': ['The stage’s two edges are walls: no fighter passes them.', ['8.2'], H],
    'R-043': ['A fighter pushed into a wall stays; the attacker is pushed back instead.', ['8.2'], H],
    'R-044': ['An ember that reaches an edge is gone.', [], L, 'ASSUME']
  };
  const rules = {};
  for (const id in RULES) { const [text, doc, conf, tag] = RULES[id]; rules[id] = { text, doc, conf, calc: tag === 'CALC', assume: tag === 'ASSUME' }; }

  window.NG.data.r1 = {
    rules,
    /* the design document, as the task card names its sections */
    sections: [
      { id: '1', name: 'Round and victory' }, { id: '2', name: 'Fighters' }, { id: '3', name: 'Moves' }, { id: '4', name: 'Hits' },
      { id: '5', name: 'Guard' }, { id: '6', name: 'Movement' }, { id: '7', name: 'The ember' }, { id: '8', name: 'Stage' }],
    /* docs/OPEN_QUESTIONS.md: what the document leaves open, and what the lead decided */
    questions: [
      { id: 'Q-01', sec: '3', where: '§3.4', q: 'When in a lunge does the fighter travel its 1.2 m?', decision: 'over the 5 active frames, in equal steps', reason: 'the reach of 2.4 m is given for the end of the move', rules: ['R-013'] },
      { id: 'Q-02', sec: '3', where: '§3.6', q: 'How long is an early command kept?', decision: '6 ticks', reason: 'the document says only “a moment”; a tenth of a second', rules: ['R-016'] },
      { id: 'Q-03', sec: '4', where: '§4.1', q: 'Two attacks connect in the same tick: which one lands?', decision: 'both', reason: 'a tick has no before and after', rules: ['R-024'] },
      { id: 'Q-04', sec: '4', where: '§4.4', q: 'How does a pushed fighter come to rest?', decision: 'its speed falls by the same share every tick', reason: 'the document gives the distance and the word friction, no figure', rules: ['R-023'] },
      { id: 'Q-05', sec: '6', where: '§6.2', q: 'When does a fighter turn after the opponent crosses over?', decision: 'when its recovery ends; at once if it is free', reason: 'a move is aimed when it starts', rules: ['R-036'] },
      { id: 'Q-06', sec: '8', where: '§8.2', q: 'What happens to an ember at the stage’s edge?', decision: 'it is gone', reason: 'the walls are for fighters; nothing is said to rebound', rules: ['R-044'] }],
    /* boundary/elements.md: where each element was found, and what its reference level rests on */
    elements: {
      F01: { origin: 'rule cards', basis: 'DOC §4.1' }, F02: { origin: 'rule cards', basis: 'DOC §2.1' }, F03: { origin: 'rule cards', basis: 'DOC §3.1' },
      F04: { origin: 'rule cards', basis: 'DOC §4.2' }, F05: { origin: 'rule cards', basis: 'DOC §4.4' }, F06: { origin: 'rule cards', basis: 'DOC §3.5' },
      F07: { origin: 'rule cards', basis: 'DOC §7.2' }, F08: { origin: 'rule cards', basis: 'DOC §8.2' }, F09: { origin: 'checklist', basis: 'inferred' },
      F10: { origin: 'rule cards', basis: 'DOC §4.3' }, F11: { origin: 'rule cards, checklist', basis: 'inferred' }, F12: { origin: 'rule cards', basis: 'DOC §5.1' } },
    /* what gate r1 refused: until the commit whose subject begins so, the question was not filed. No rule lacked its
       tags and no element stood twice in this run. */
    late: { commit: 'open question Q-06', rules: [], question: 'Q-06', element: null }
  };
})();
