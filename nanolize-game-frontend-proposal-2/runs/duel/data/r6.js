/* R6 · illustrative content the recording does not hold: for each element, the three texts boundary.json carries at
   delivery (what the white-box draws, the one sentence given to diffusion) and the play that tests it, or would.
   Ids, levels and classes are the recording's; `late` names the fields the r6 gate found missing at its first try:
   none in this run, the gate passed at once. */
window.NG = window.NG || {}; NG.data = NG.data || {};
NG.data.r6 = {
  vis: { A: 'anchored', O: 'overlay', H: 'hidden' },
  visTitle: { A: 'anchored: the player decides by it, so the white-box draws it from the kernel’s geometry and diffusion may not move it',
    O: 'overlay: the player needs the value, not a shape; a deterministic overlay shows it',
    H: 'hidden: the rules use it; the player does not see it' },
  late: {},
  elements: {
    F01: { whitebox: 'one box in front of the fighter for each move, shown while the move is active',
      diffusion: 'An arm or a leg that strikes inside the drawn box and never reaches past it.',
      play: 'exploit-F01-tip-range: fights at the very tip of each move’s reach' },
    F02: { whitebox: 'the fighter’s box: 1.8 m tall standing, 1.1 m crouching',
      diffusion: 'A body whose pose fills the box: upright, or folded low.',
      play: 'exploit-F02-low-profile: crouches under high hits' },
    F03: { whitebox: 'a bar over the fighter: start-up, the active frames one by one, recovery',
      diffusion: 'The strike itself, frame by frame, between the wind-up and the return.',
      play: 'exploit-F03-meaty: lands a late active frame on a fighter that gets up' },
    F04: { whitebox: 'a stun counter over the struck fighter, in tenths of a second',
      diffusion: 'The reel after a hit and the fall after a sweep, as long as the counter runs.',
      play: 'exploit-F04-punish: strikes in the first tick after a stopped move' },
    F05: { whitebox: 'the fighter’s box at its new place, one step back',
      diffusion: 'Feet that skid back over the ground after a hit or a block.',
      play: 'exploit-F05-push-out: pushes the opponent out of its own reach' },
    F06: { whitebox: 'the fighter’s box along the arc that gravity gives, tick by tick',
      diffusion: 'A tucked jump whose body stays inside the moving box.',
      play: 'adv-corner-cross-up: hops over a cornered fighter, where the fixed parabola and the arc under gravity come down on different sides' },
    F07: { whitebox: 'a small circle that moves 7 m/s along the thrower’s facing',
      diffusion: 'A ball of embers with a short tail of sparks, no larger than the circle.',
      play: 'exploit-F07-ember-trade: throws so that both embers land in the same tick' },
    F08: { whitebox: 'the two walls as lines at 0 m and at 16 m',
      diffusion: 'A plain stone wall at each end of the floor, flush with the lines.',
      play: 'exploit-F08-corner: keeps the opponent against a wall' },
    F09: { whitebox: 'a facing mark that flips at once',
      diffusion: 'A fighter that turns on its heel instead of flipping.',
      play: 'exploit-F09-turnaround and exploit-F06-cross-up: crossing over to strike from behind' },
    F10: { whitebox: 'a ring round the fighter that empties over 30 ticks',
      diffusion: 'The rise from the ground, finished as the ring runs out.',
      play: 'exploit-F10-wake-up: stands over a fallen fighter and strikes as it gets up' },
    F11: { whitebox: 'nothing: the buffer is not shown',
      diffusion: 'Nothing to paint: it only decides the tick a move starts.',
      play: 'a longer run of exploit-F11-buffer: at 3,600 twin matches its interval still crosses +δ' },
    F12: { whitebox: 'a guard mark in front of the fighter, high or low',
      diffusion: 'Arms raised before the face, or a crouched block at the knees.',
      play: 'exploit-F12-mix-up: alternates sweeps and jabs against a guard' }
  },
  files: {
    game: 'the game as one page; it plays at the boundary levels, the reference is a switch',
    table: 'the boundary for readers: a row per element with its evidence, then what a one-box-per-fighter cut would lose',
    json: 'the same boundary, machine-read: level, class, basis, visibility, evidence, the two texts',
    retro: 'how the boundary was found: refusals, laps, sessions, matches'
  },
  proposed: 'Which levels the built page runs is not machine-read today: a field in dist/game.manifest.json (or window.GAME_DEBUG) naming the active level of every element.'
};
