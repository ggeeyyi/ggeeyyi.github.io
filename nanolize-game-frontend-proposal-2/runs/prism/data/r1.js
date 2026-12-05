/* r1: what the provenance weave needs and the recording does not hold. Illustrative, and in step with the recording:
   60 rules on 9 cards (ids, categories and the elements each rule reads are the recording's), 14 elements, the story
   of gate r1 (rules/win-timeout.md carried no source tag and E08 stood twice until the commit "win-timeout: …").
   In a real run this is rules/index.jsonl, boundary/elements.json and docs/OPEN_QUESTIONS.md (the first two proposed). */
(function () {
  'use strict';
  /* a rule: [statement as its card holds it, the sections of the design document it cites, confidence, other tags] */
  const H = 'high', M = 'medium', L = 'low';
  const RULES = {
    // rules/economy.md
    'R-001': ['Each side starts with 200 energy.', ['2.1'], H],
    'R-002': ['A held Prism Node pays 3 energy every second.', ['2.1'], H],
    'R-003': ['A node both sides stand on pays nobody.', ['2.2'], M],
    'R-004': ['A node changes hands after one side alone stands on it for 3 s.', ['2.2'], H],
    'R-005': ['Costs: Lancer 50, Mortar 80, Warden 60 energy.', ['2.3'], H],
    'R-006': ['The spawn queue holds three orders; the next unit appears once the pad is clear.', ['2.3'], H],
    'R-007': ['Respawn timer: a destroyed unit can be ordered again after 240 ticks (8 s).', ['2.3'], M, 'CALC'],
    'R-008': ['Income stops while the match is paused.', [], L, 'ASSUME'],
    // rules/combat-beam.md
    'R-009': ['Lancer beam: 14 damage, range 14 m, one shot every 1.2 s.', ['3.1'], H],
    'R-010': ['A beam is resolved along a line: it hits the first shape it meets, unit or wall.', ['4.1'], H],
    'R-011': ['From high ground a beam reaches 3 m farther.', ['6.2'], H],
    'R-012': ['A Lancer charges for 12 ticks (0.4 s) before the beam leaves.', ['4.1'], M, 'CALC'],
    'R-013': ['A beam stops at the first unit it hits: it does not pierce.', ['4.1'], H],
    'R-014': ['Damage lands when a shot resolves: a beam at once, a shell at touchdown.', ['4.4'], H],
    // rules/combat-mortar.md
    'R-015': ['A shell flies distance / 12 s to its aim point, which may lie in fog.', ['4.2'], M, 'CALC'],
    'R-016': ['Splash: 30 damage within 2.0 m of the landing point, and a knockback.', ['4.2'], M],
    'R-017': ['A Mortar sets up for 0.6 s before it fires and cannot move meanwhile.', ['3.2'], H],
    'R-018': ['The blast lasts 3 ticks: any shape that touches its circle in that window is hit once.', ['4.2'], M],
    'R-019': ['Mortar reload: 3.2 s, counted from the end of the set-up.', ['3.2'], H],
    'R-020': ['A shield turned toward the landing point blocks the splash.', ['4.3'], M],
    // rules/combat-melee.md
    'R-021': ['The Warden’s shield blocks every hit that arrives inside its 120° front arc.', ['4.3'], H],
    'R-022': ['Warden strike: 22 damage, reach 1.6 m, one every 1.0 s.', ['3.3'], H],
    'R-023': ['A blocked hit does no damage; the shield itself has no hit points.', ['4.3'], H],
    'R-024': ['A destroyed unit leaves a corpse that blocks for 0.5 s.', ['4.4'], H],
    'R-025': ['The Core has 600 hit points and cannot be repaired.', ['1.1'], H],
    'R-026': ['A unit attacks only what its side can see.', ['7.1'], H],
    // rules/movement.md
    'R-027': ['Speeds: Lancer 4.0, Mortar 2.5, Warden 3.2 m/s.', ['5.1'], H],
    'R-028': ['A unit turns at 360°/s and moves off once it faces its heading.', ['5.1'], M],
    'R-029': ['Units are circles that push each other apart; none overlap.', ['5.2'], H],
    'R-030': ['Walls stop movement; a unit slides along a wall.', ['6.1'], H],
    'R-031': ['A knocked-back unit slides away from the impact until friction or a wall stops it.', ['5.3'], H],
    'R-032': ['A unit pushed against a wall stays; the pusher goes round.', ['5.2'], M],
    'R-033': ['A corpse blocks movement like a unit until it is gone.', ['5.2', '4.4'], M],
    'R-034': ['A move order runs in a straight line to its point; there is no path-finding.', ['5.1'], H],
    'R-035': ['Nothing leaves the arena: its edge acts as a wall.', [], L, 'ASSUME'],
    // rules/vision.md
    'R-036': ['A side sees what lies inside the vision radius of any of its units.', ['7.1'], H],
    'R-037': ['A wall hides what stands behind it, inside the radius too.', ['7.2', '6.1'], M],
    'R-038': ['Vision radius: Lancer 12 m, Mortar 9 m, Warden 8 m, Core 10 m.', ['7.1'], H],
    'R-039': ['Who holds each Prism Node is shown to both sides.', ['7.3'], H],
    'R-040': ['A target that leaves sight is dropped; the order becomes a move to where it was last seen.', ['7.2'], M],
    'R-041': ['Both Cores are always shown.', ['7.3'], H],
    'R-042': ['The computer is given only what its side sees.', ['8.1'], H],
    // rules/abilities.md
    'R-043': ['A beam that meets a prism turns by 30° and goes on.', ['6.3'], H],
    'R-044': ['A refracted beam keeps the range it has left, the high-ground bonus included.', ['6.3', '6.2'], M],
    'R-045': ['A refracted beam goes on as a beam: units, walls and the Core stop it alike.', ['6.3'], H],
    'R-046': ['A beam that only touches a wall’s corner is stopped.', ['6.1'], L, 'ASSUME'],
    'R-047': ['A Mortar on high ground fires 3 m farther.', ['6.2'], H],
    'R-048': ['The shield is raised by an order and drops for the Warden’s own strike.', ['3.3'], H],
    'R-049': ['A Warden with its shield raised turns at half rate.', ['3.3'], H],
    'R-050': ['A shell flies over walls; only its landing point counts.', ['4.2'], M],
    'R-051': ['A unit knocked back during its wind-up loses the attack.', ['5.3'], M],
    'R-052': ['A unit carries one order; a new order replaces it.', ['3.4'], H],
    'R-053': ['The two difficulties differ only in how often the computer acts: every 30 ticks, every 6.', ['8.2'], L, 'ASSUME'],
    // rules/win.md
    'R-054': ['A side wins the moment the enemy Core has no hit points left.', ['1.1'], H],
    'R-055': ['The match ends at tick 10,800 (6 min at 30 ticks a second).', ['1.2'], H, 'CALC'],
    'R-056': ['At time-out the side that holds more Prism Nodes wins.', ['1.2'], H],
    'R-057': ['Both Cores destroyed in the same tick: a draw.', ['1.1'], L, 'ASSUME'],
    // rules/win-timeout.md
    'R-058': ['A node being taken at time-out counts for its last holder.', [], L, 'ASSUME'],
    'R-059': ['Equal nodes at time-out: the Core with more hit points wins.', [], L, 'ASSUME'],
    'R-060': ['Equal again: a draw.', [], L, 'ASSUME']
  };
  const rules = {};
  for (const id in RULES) { const [text, doc, conf, tag] = RULES[id]; rules[id] = { text, doc, conf, calc: tag === 'CALC', assume: tag === 'ASSUME' }; }

  window.NG.data.r1 = {
    rules,
    /* the design document, as the task card names its sections */
    sections: [
      { id: '1', name: 'Match and victory' }, { id: '2', name: 'Economy' }, { id: '3', name: 'Units' }, { id: '4', name: 'Combat' },
      { id: '5', name: 'Movement' }, { id: '6', name: 'Arena' }, { id: '7', name: 'Vision' }, { id: '8', name: 'Computer' }],
    /* docs/OPEN_QUESTIONS.md: what the document leaves open, and what the lead decided */
    questions: [
      { id: 'Q-01', sec: '1', where: '§1.1', q: 'Both Cores fall in the same tick: who wins?', decision: 'a draw', reason: 'nothing is first inside one tick', rules: ['R-057'] },
      { id: 'Q-02', sec: '2', where: '§2.1', q: 'Does income run while the match is paused?', decision: 'no', reason: 'a pause stops the clock', rules: ['R-008'] },
      { id: 'Q-03', sec: '3', where: '§3.2 against §4.2', q: 'Mortar splash: 1.5 m or 2.0 m?', decision: '2.0 m', reason: 'the table is the later text', rules: ['R-016', 'R-018'] },
      { id: 'Q-04', sec: '4', where: '§4.1', q: 'A beam only touches a wall’s corner: stopped or not?', decision: 'stopped', reason: '§6.1: walls block beams, and touching counts', rules: ['R-046'] },
      { id: 'Q-05', sec: '4', where: '§4.2', q: 'Does a shell pass over a wall?', decision: 'yes', reason: '§3.2 calls the shell arcing', rules: ['R-050'] },
      { id: 'Q-06', sec: '6', where: '§6', q: 'What happens at the arena’s edge?', decision: 'it acts as a wall', reason: 'simple, and it can be tested', rules: ['R-035'] },
      { id: 'Q-07', sec: '7', where: '§7.2', q: 'Does a wall hide a unit inside the vision radius?', decision: 'yes', reason: '§6.1 says walls block sight', rules: ['R-037'] },
      { id: 'Q-08', sec: '8', where: '§8.2', q: 'How much slower is baseline-easy?', decision: 'it acts every 30 ticks, baseline-hard every 6', reason: 'the document says only slower and faster', rules: ['R-053'] },
      { id: 'Q-09', sec: '1', where: '§1.2', q: 'Equal nodes at time-out: who wins?', decision: 'more Core hit points; equal again is a draw', reason: 'simple, and it can be tested', rules: ['R-058', 'R-059', 'R-060'] }],
    /* boundary/elements.md: where each element was found, and what its reference level rests on */
    elements: {
      E01: { origin: 'rule cards', basis: 'DOC §4.1' }, E02: { origin: 'rule cards', basis: 'DOC §4.3' }, E03: { origin: 'rule cards', basis: 'DOC §4.1' },
      E04: { origin: 'rule cards', basis: 'DOC §4.2' }, E05: { origin: 'rule cards', basis: 'inferred' }, E06: { origin: 'rule cards', basis: 'DOC §2.3' },
      E07: { origin: 'rule cards', basis: 'DOC §5.3' }, E08: { origin: 'rule cards, checklist', basis: 'DOC §5.2' }, E09: { origin: 'checklist', basis: 'inferred' },
      E10: { origin: 'rule cards', basis: 'DOC §6.1' }, E11: { origin: 'rule cards', basis: 'DOC §6.2' }, E12: { origin: 'rule cards', basis: 'DOC §6.3' },
      E13: { origin: 'rule cards', basis: 'DOC §7.2' }, E14: { origin: 'checklist', basis: 'DOC §4.4' } },
    /* what gate r1 refused: until the commit whose subject begins so, these rules had no tag, the question was not
       filed and the element stood in two rows */
    late: { commit: 'win-timeout:', rules: ['R-058', 'R-059', 'R-060'], question: 'Q-09', element: 'E08' }
  };
})();
