/* r3: what "One tick, two readers" needs and the recording does not hold. Illustrative, true to the shared game.
   tick: ONE tick of the render contract, as the page's export entry would write it (verify/play-kit/sample.jsonl):
         a Lancer's beam passes a wall's end, turns 30° at a prism and hits a Mortar on the high ground, while that
         Mortar's shell is on its way and two Wardens meet shield to shield. Metres, y down, 30 ticks a second.
         Proposed: every geometry part carries `el` and `level` (null where the part belongs to no ladder), and the
         shapes come from a closed set: circle, capsule, segment, polygon, arc, polyline.
   stated: what the records say of the page and no program checks. */
NG.data.r3 = {
  tick: {
    tick: 2715, timeSec: 90.5, seed: 9041, view: 'p1', levels: 'reference',
    camera: { positionM: [24, 16, 40], pitchDeg: 90, fovDeg: 43.6, viewM: [48, 32] },
    fog: { radiusM: 9.0, occluders: 'wall', sources: ['u17', 'u08'],
      geometry: [{ el: 'E13', level: 'L2', shape: 'circle', centerM: [14.2, 9.4], radiusM: 9.0 },
                 { el: 'E13', level: 'L2', shape: 'circle', centerM: [21.6, 20.6], radiusM: 9.0 }] },
    entities: [
      { id: 'u17', class: 'lancer', owner: 'p1',
        geometry: [{ el: 'E01', level: 'L2', shape: 'capsule', aM: [13.91, 9.34], bM: [14.49, 9.46], radiusM: 0.35 }],
        state: { hp: 64, hpMax: 80, facingDeg: 11.6 },
        action: 'fire_beam', appearance: 'a slim armored trooper carrying a long crystal lance, ridged shoulder plates',
        hints: [{ kind: 'muzzle_flash', event: 'beam_fired', shape: 'circle', centerM: [14.84, 9.53], radiusM: 0.3, color: '#FF9F1C', holdTicks: 7, ageTicks: 0 }] },
      { id: 'b17-2715', class: 'beam', owner: 'p1',
        geometry: [{ el: 'E03', level: 'L1', shape: 'polyline', pointsM: [[14.84, 9.53], [22.0, 11.0], [26.49, 14.98]], widthM: 0.4 }],
        state: { damage: 18 },
        action: 'beam', appearance: 'a thin bright beam of pale light',
        hints: [{ kind: 'beam_bar', event: 'beam_fired', shape: 'polyline', pointsM: [[14.84, 9.53], [22.0, 11.0], [26.49, 14.98]], widthM: 0.4, color: '#FF9F1C', holdTicks: 7, ageTicks: 0 }] },
      { id: 'u31', class: 'mortar', owner: 'p2',
        geometry: [{ el: 'E01', level: 'L2', shape: 'capsule', aM: [26.77, 15.09], bM: [26.21, 14.88], radiusM: 0.35 }],
        state: { hp: 52, hpMax: 70, facingDeg: 200.0 },
        action: 'reload', appearance: 'a squat walker with a short wide mortar tube on its back, a smooth round helmet',
        hints: [{ kind: 'hit_spark', event: 'hit', shape: 'circle', centerM: [26.49, 14.98], radiusM: 0.25, color: '#FF4D6D', holdTicks: 7, ageTicks: 0 }] },
      { id: 's3', class: 'shell', owner: 'p2',
        geometry: [{ el: 'E04', level: 'L2', shape: 'circle', centerM: [19.32, 18.02], radiusM: 0.15 },
                   { el: 'E04', level: 'L2', shape: 'circle', centerM: [17.0, 19.0], radiusM: 2.0, role: 'landing', impactTick: 2726 }],
        state: { launchedTick: 2681 },
        action: 'fly', appearance: 'a dull metal shell trailing thin smoke', hints: [] },
      { id: 'u08', class: 'warden', owner: 'p1',
        geometry: [{ el: 'E01', level: 'L2', shape: 'capsule', aM: [21.3, 20.6], bM: [21.9, 20.6], radiusM: 0.35 },
                   { el: 'E02', level: 'L2', shape: 'arc', centerM: [21.6, 20.6], radiusM: 0.9, facingDeg: 0.0, spanDeg: 120 }],
        state: { hp: 118, hpMax: 140, facingDeg: 0.0, windupTicksLeft: 6 },
        action: 'strike_windup', appearance: 'a heavy trooper holding a broad curved shield in front, ridged shoulder plates',
        hints: [{ kind: 'block_spark', event: 'shield_block', shape: 'circle', centerM: [22.5, 20.6], radiusM: 0.2, color: '#3FD0FF', holdTicks: 2, ageTicks: 1 }] },
      { id: 'u26', class: 'warden', owner: 'p2',
        geometry: [{ el: 'E01', level: 'L2', shape: 'capsule', aM: [23.7, 20.6], bM: [23.1, 20.6], radiusM: 0.35 },
                   { el: 'E02', level: 'L2', shape: 'arc', centerM: [23.4, 20.6], radiusM: 0.9, facingDeg: 180.0, spanDeg: 120 }],
        state: { hp: 96, hpMax: 140, facingDeg: 180.0 },
        action: 'recover', appearance: 'a heavy trooper holding a broad curved shield in front, a smooth round helmet', hints: [] },
      { id: 'c2', class: 'corpse', owner: 'p2',
        geometry: [{ el: 'E14', level: 'L1', shape: 'circle', centerM: [22.3, 22.7], radiusM: 0.45 }],
        state: { ticksLeft: 9 },
        action: 'fall', appearance: 'a fallen trooper lying face down, a smooth round helmet', hints: [] },
      { id: 'prism-2', class: 'prism', owner: null,
        geometry: [{ el: 'E12', level: 'L1', shape: 'polygon', pointsM: [[22.0, 10.25], [22.65, 11.38], [21.35, 11.38]], refractDeg: 30 }],
        state: {}, action: 'idle', appearance: 'a waist-high crystal prism on a stone base', hints: [] },
      { id: 'prism-3', class: 'prism', owner: null,
        geometry: [{ el: 'E12', level: 'L1', shape: 'polygon', pointsM: [[25.2, 23.15], [24.55, 22.02], [25.85, 22.02]], refractDeg: 30 }],
        state: {}, action: 'idle', appearance: 'a waist-high crystal prism on a stone base', hints: [] },
      { id: 'wall-4', class: 'wall', owner: null,
        geometry: [{ el: 'E10', level: 'L2', shape: 'segment', aM: [19.0, 11.2], bM: [19.0, 15.2], thicknessM: 0.5 },
                   { el: 'E10', level: 'L2', shape: 'segment', aM: [19.0, 15.2], bM: [17.2, 15.2], thicknessM: 0.5 }],
        state: {}, action: 'idle', appearance: 'a low wall of grey stone blocks', hints: [] },
      { id: 'wall-5', class: 'wall', owner: null,
        geometry: [{ el: 'E10', level: 'L2', shape: 'segment', aM: [29.0, 20.8], bM: [29.0, 16.8], thicknessM: 0.5 },
                   { el: 'E10', level: 'L2', shape: 'segment', aM: [29.0, 16.8], bM: [30.8, 16.8], thicknessM: 0.5 }],
        state: {}, action: 'idle', appearance: 'a low wall of grey stone blocks', hints: [] },
      { id: 'hg-1', class: 'highground', owner: null,
        geometry: [{ el: 'E11', level: 'L1', shape: 'polygon', pointsM: [[25.4, 11.6], [31.4, 11.6], [31.4, 16.0], [27.0, 16.0], [25.4, 14.4]], rangeBonusM: 2 }],
        state: {}, action: 'idle', appearance: 'a raised stone terrace with a short ramp', hints: [] },
      { id: 'node-1', class: 'node', owner: 'p1',
        geometry: [{ el: null, level: null, shape: 'circle', centerM: [17.0, 5.0], radiusM: 2.5 }],
        state: { held: 'p1', capture: 1.0 },
        action: 'idle', appearance: 'a round stone platform with a glowing crystal at its center', hints: [] },
      { id: 'node-4', class: 'node', owner: 'p2',
        geometry: [{ el: null, level: null, shape: 'circle', centerM: [31.0, 27.0], radiusM: 2.5 }],
        state: { held: 'p2', capture: 1.0 },
        action: 'idle', appearance: 'a round stone platform with a glowing crystal at its center', hints: [] }
    ],
    events: [
      { type: 'beam_fired', by: 'u17', pathM: [[14.84, 9.53], [22.0, 11.0], [26.49, 14.98]], refractedAt: 'prism-2', lengthM: 13.31 },
      { type: 'hit', by: 'u17', target: 'u31', atM: [26.49, 14.98], damage: 18 }
    ]
  },
  /* a hint that is held for fewer ticks than this may fall between two frames of a 24 fps video */
  holdLine: { ticks: 4, says: '4 ticks = 3 frames at 24 fps' },
  stated: [
    { id: 'switch', label: 'level switch shown', says: 'The page shows which levels it runs at and switches between the boundary and the reference.' },
    { id: 'export', label: 'contract exported every tick', says: 'The export entry writes the render contract of every tick.' },
    { id: 'debug', label: 'read-only GAME_DEBUG', says: 'window.GAME_DEBUG gives the state and cannot change it.' },
    { id: 'frame', label: 'runs in a sandboxed frame', says: 'No Worker, no storage, a fallback where pointer lock is refused.' },
    { id: 'kit', label: 'play kit for the player role', says: 'verify/play-kit/ and verify/API.md are written.' }
  ]
};
