/* r3: what "One tick, two readers" needs and the recording does not hold. Illustrative, true to the shared game.
   tick: ONE tick of the render contract, as the page's export entry would write it (verify/play-kit/sample.jsonl):
         the second active frame of a lunge meets a high guard: the hit is stopped, block-stun begins and the
         guarding fighter starts to slide back, while the attacker's ember, which the other hopped over, is about
         to leave at the right edge. A side view: metres, x to the right, y up from the ground, 60 ticks a second
         (camera pitch 0: it looks along the ground). This game has no fog: the fog block is there, and empty.
         Proposed: every geometry part carries `el` and `level` (null where the part belongs to no ladder), and the
         shapes come from a closed set: circle, capsule, segment, polygon, arc, polyline.
   stated: what the records say of the page and no program checks. */
NG.data.r3 = {
  tick: {
    tick: 1284, timeSec: 21.4, seed: 4107, view: 'p1', levels: 'reference',
    camera: { positionM: [8, 3, 12], pitchDeg: 0, fovDeg: 28.1, viewM: [16, 6] },
    fog: { radiusM: null, occluders: null, sources: [], geometry: [] },
    entities: [
      { id: 'p1', class: 'fighter', owner: 'p1',
        geometry: [{ el: 'F02', level: 'L2', shape: 'polygon', pointsM: [[6.8, 0], [7.6, 0], [7.6, 0.85], [6.8, 0.85]], part: 'legs' },
                   { el: 'F02', level: 'L2', shape: 'polygon', pointsM: [[6.8, 0.85], [7.6, 0.85], [7.6, 1.5], [6.8, 1.5]], part: 'torso' },
                   { el: 'F02', level: 'L2', shape: 'polygon', pointsM: [[7.0, 1.5], [7.4, 1.5], [7.4, 1.8], [7.0, 1.8]], part: 'head' },
                   { el: 'F09', level: 'L1', shape: 'polygon', pointsM: [[7.6, 1.4], [7.82, 1.52], [7.6, 1.64]], role: 'facing' },
                   { el: 'F01', level: 'L2', shape: 'polygon', pointsM: [[7.2, 0.7], [8.4, 0.7], [8.4, 1.25], [7.2, 1.25]], role: 'hit box', frame: 2 },
                   { el: 'F03', level: 'L2', shape: 'segment', aM: [7.06, 2.08], bM: [7.15, 2.08], thicknessM: 0.1, role: 'active frames' }],
        state: { hp: 78, hpMax: 100, facingDeg: 0, move: 'lunge', frame: 'active 2 of 5', carriedM: 0.48 },
        action: 'lunge_active', appearance: 'a lean duellist in a short cloak, a strip of red cloth round the right arm',
        hints: [{ kind: 'lunge_trail', event: 'move_active', shape: 'polyline', pointsM: [[7.2, 0.98], [8.4, 0.98]], widthM: 0.3, color: '#FF9F1C', holdTicks: 10, ageTicks: 1 }] },
      { id: 'p2', class: 'fighter', owner: 'p2',
        geometry: [{ el: 'F02', level: 'L2', shape: 'polygon', pointsM: [[8.3, 0], [9.1, 0], [9.1, 0.85], [8.3, 0.85]], part: 'legs' },
                   { el: 'F02', level: 'L2', shape: 'polygon', pointsM: [[8.3, 0.85], [9.1, 0.85], [9.1, 1.5], [8.3, 1.5]], part: 'torso' },
                   { el: 'F02', level: 'L2', shape: 'polygon', pointsM: [[8.5, 1.5], [8.9, 1.5], [8.9, 1.8], [8.5, 1.8]], part: 'head' },
                   { el: 'F09', level: 'L1', shape: 'polygon', pointsM: [[8.3, 1.4], [8.08, 1.52], [8.3, 1.64]], role: 'facing' },
                   { el: 'F12', level: 'L1', shape: 'segment', aM: [8.14, 0.9], bM: [8.14, 1.8], thicknessM: 0.08, role: 'guard', height: 'high' },
                   { el: 'F12', level: 'L1', shape: 'arc', centerM: [8.3, 0.98], radiusM: 0.62, facingDeg: 180, spanDeg: 70, role: 'block' },
                   { el: 'F04', level: 'L2', shape: 'segment', aM: [8.3, 2.08], bM: [8.7, 2.08], thicknessM: 0.06, role: 'stun' },
                   { el: 'F05', level: 'L2', shape: 'segment', aM: [8.7, 0.06], bM: [9.5, 0.06], thicknessM: 0.03, role: 'slide' }],
        state: { hp: 64, hpMax: 100, facingDeg: 180, guard: 'high', blockStunTicksLeft: 10, slideM: 0.8 },
        action: 'block', appearance: 'a lean duellist in a short cloak, a strip of blue cloth round the left arm',
        hints: [{ kind: 'block_spark', event: 'block', shape: 'circle', centerM: [8.3, 0.98], radiusM: 0.2, color: '#3FD0FF', holdTicks: 10, ageTicks: 0 },
                { kind: 'slide_dust', event: 'pushback', shape: 'circle', centerM: [9.0, 0.08], radiusM: 0.22, color: '#C9B28F', holdTicks: 12, ageTicks: 0 }] },
      { id: 'ember-1', class: 'ember', owner: 'p1',
        geometry: [{ el: 'F07', level: 'L1', shape: 'circle', centerM: [15.1, 1.25], radiusM: 0.12 }],
        state: { thrownTick: 1206, speedMps: 7, headingDeg: 0, damage: 8 },
        action: 'fly', appearance: 'a fist-sized glowing coal trailing sparks',
        hints: [{ kind: 'ember_glow', event: 'ember_flight', shape: 'circle', centerM: [15.1, 1.25], radiusM: 0.3, color: '#FF6B2C', holdTicks: 3, ageTicks: 0 }] },
      { id: 'edge-1', class: 'stage', owner: null,
        geometry: [{ el: 'F08', level: 'L2', shape: 'segment', aM: [0, 0], bM: [0, 6], thicknessM: 0.16 }],
        state: {}, action: 'idle', appearance: 'a plain stone wall at the end of the floor', hints: [] },
      { id: 'edge-2', class: 'stage', owner: null,
        geometry: [{ el: 'F08', level: 'L2', shape: 'segment', aM: [16, 0], bM: [16, 6], thicknessM: 0.16 }],
        state: {}, action: 'idle', appearance: 'a plain stone wall at the end of the floor', hints: [] },
      { id: 'ground', class: 'stage', owner: null,
        geometry: [{ el: null, level: null, shape: 'polyline', pointsM: [[16, 0], [12, 0], [0, 0]], widthM: 0.06 }],
        state: {}, action: 'idle', appearance: 'a flat stone floor under a low ember-lit sky', hints: [] }
    ],
    events: [
      { type: 'block', by: 'p2', target: 'p1', move: 'lunge', guard: 'high', atM: [8.3, 0.98], blockStunTicks: 10 },
      { type: 'pushback', by: 'p1', target: 'p2', cause: 'block', distanceM: 0.8 }
    ]
  },
  /* a hint that is held for fewer ticks than this may fall between two frames of a 24 fps video */
  holdLine: { ticks: 8, says: '8 ticks = 3 frames at 24 fps' },
  stated: [
    { id: 'switch', label: 'level switch shown', says: 'The page shows which levels it runs at and switches between the boundary and the reference.' },
    { id: 'export', label: 'contract exported every tick', says: 'The export entry writes the render contract of every tick.' },
    { id: 'debug', label: 'read-only GAME_DEBUG', says: 'window.GAME_DEBUG gives the state and cannot change it.' },
    { id: 'frame', label: 'runs in a sandboxed frame', says: 'No Worker, no storage, a fallback where pointer lock is refused.' },
    { id: 'kit', label: 'play kit for the player role', says: 'verify/play-kit/ and verify/API.md are written.' }
  ]
};
