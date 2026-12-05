/* r2: what the Switch board needs and the recording does not hold. Illustrative, true to the shared game.
   ladder: for every level of every element the four statements of its row in boundary/elements.md
           (what the kernel stores, how it settles, what the white-box draws, what diffusion fills).
   failing: the last output line of a switch's unit test while it fails (verify/unit.json would carry it). */
NG.data.r2 = {
  ladder: {
    F01: {
      L0: { stores: 'Nothing of its own.', settles: 'A move hits when the two bodies touch.', draws: 'Nothing.', fills: 'The limb that strikes.' },
      L1: { stores: 'One box for each move, as long as the move’s reach.', settles: 'A hit when that box overlaps a hurt box, at any active frame.', draws: 'The box, while the move is active.', fills: 'The arm or the leg inside it.' },
      L2: { stores: 'A box for every active frame of every move.', settles: 'A hit when the frame’s box overlaps a hurt box: the tip reaches farthest on one frame only.', draws: 'The box of the frame.', fills: 'The limb’s swing, its trail.' }
    },
    F02: {
      L0: { stores: 'One box, 0.8 m wide and 1.8 m tall.', settles: 'Any hit box that overlaps it hits, crouching or not.', draws: 'One box.', fills: 'The posture.' },
      L1: { stores: 'Two boxes: 1.8 m tall standing, 1.1 m crouching.', settles: 'A high hit passes over the crouching box.', draws: 'The box of the posture.', fills: 'The body inside it.' },
      L2: { stores: 'Three boxes: head, torso and legs, moved by the posture and the move.', settles: 'A hit has to overlap one of the three: a lean takes the head out of a jab.', draws: 'The three boxes.', fills: 'Limbs, cloth, hair.' }
    },
    F03: {
      L0: { stores: 'A move’s length.', settles: 'The move can hit from its first tick to its last.', draws: 'The move’s name.', fills: 'The whole motion.' },
      L1: { stores: 'Start-up, one active window and recovery, in ticks.', settles: 'It can hit at any tick of the window, with one reach.', draws: 'A bar: start-up, active, recovery.', fills: 'The motion between the three.' },
      L2: { stores: 'A table: for every active frame its box.', settles: 'Tested frame by frame: a late frame can meet a fighter as it gets up.', draws: 'The bar, and the frame it is at.', fills: 'The strike’s arc, motion blur.' }
    },
    F04: {
      L0: { stores: 'Nothing.', settles: 'A struck fighter can act in the next tick.', draws: 'Nothing.', fills: 'A flinch.' },
      L1: { stores: 'Stun in tenths of a second: 0.2 s after a jab or a block, 0.3 s after a lunge or an ember, 0.7 s down.', settles: 'The struck fighter is held for the rounded time.', draws: 'A stun counter, in tenths.', fills: 'The reel, the fall.' },
      L2: { stores: 'Stun in ticks: 14 and 20, 10 on a block, 40 down.', settles: 'Held for exactly those ticks: one tick decides who moves first.', draws: 'The counter, in ticks.', fills: 'The reel, the fall.' }
    },
    F05: {
      L0: { stores: 'Nothing.', settles: 'A hit or a block moves nobody.', draws: 'Nothing.', fills: 'A stagger on the spot.' },
      L1: { stores: 'Two steps: 0.5 m on a hit, 0.8 m on a block.', settles: 'The fighter is moved by the step in one tick and stops at a wall.', draws: 'The fighter at its new place.', fills: 'The slide between the two places.' },
      L2: { stores: 'A velocity for each fighter and a friction.', settles: 'The push is an impulse that slides off over several ticks; a second hit can land before it ends.', draws: 'The fighter’s place at every tick.', fills: 'Dust under the feet.' }
    },
    F06: {
      L0: { stores: 'Nothing in the air.', settles: 'A hop puts the fighter 2.4 m forward in one tick.', draws: 'The fighter at its landing place.', fills: 'The whole jump.' },
      L1: { stores: 'A parabola fixed at take-off: 36 ticks, apex 1.6 m, 2.4 m forward.', settles: 'The fighter follows the curve whatever happens and lands where it ends.', draws: 'The fighter along the curve.', fills: 'The tuck, the landing.' },
      L2: { stores: 'A velocity, and gravity.', settles: 'Height and place come from the velocity at every tick: a wall under the hop shortens it.', draws: 'The fighter at every tick.', fills: 'The tuck, the landing, dust.' }
    },
    F07: {
      L0: { stores: 'Nothing in flight.', settles: 'An ember hits what stands in its path in the tick it is thrown.', draws: 'A line, for one tick.', fills: 'A streak of fire.' },
      L1: { stores: 'A position and a speed of 7 m/s.', settles: 'It moves every tick: it can be hopped over, guarded late, or met by the other ember.', draws: 'A small circle on its way.', fills: 'The glow, the sparks.' }
    },
    F08: {
      L0: { stores: 'Nothing.', settles: 'A fighter can walk and be pushed past 0 m and 16 m.', draws: 'Nothing.', fills: 'The edge as scenery.' },
      L1: { stores: 'Two walls, at 0 m and at 16 m.', settles: 'No fighter passes a wall; a push into it is lost.', draws: 'Two lines.', fills: 'The stone of the walls.' },
      L2: { stores: 'The two walls, and who pushed.', settles: 'A push into a wall goes to the attacker instead: the corner does not hold a fighter for ever.', draws: 'The two lines.', fills: 'The stone of the walls.' }
    },
    F09: {
      L0: { stores: 'The facing.', settles: 'A fighter faces the opponent at every tick.', draws: 'The facing mark.', fills: 'The turn itself.' },
      L1: { stores: 'The facing, and whether a turn is waiting.', settles: 'After a cross-over the fighter turns when its recovery ends; a move under way keeps its direction.', draws: 'The facing mark, when it turns.', fills: 'The body’s turn.' }
    },
    F10: {
      L0: { stores: 'Nothing.', settles: 'A fighter that gets up can be hit at once.', draws: 'Nothing.', fills: 'The rise.' },
      L1: { stores: 'A count of 30 ticks.', settles: 'Nothing hits the fighter while the count runs.', draws: 'A ring that empties.', fills: 'The rise from the ground.' }
    },
    F11: {
      L0: { stores: 'Nothing.', settles: 'An input given during a recovery is lost.', draws: 'Nothing.', fills: 'Nothing.' },
      L1: { stores: 'The last input and its age.', settles: 'An input no older than 6 ticks starts on the first free tick.', draws: 'Nothing.', fills: 'Nothing.' }
    },
    F12: {
      L0: { stores: 'A flag: the guard is up.', settles: 'A guard stops every hit.', draws: 'One guard mark.', fills: 'How the arms are held.' },
      L1: { stores: 'The guard and its height.', settles: 'A high guard stops high and mid, a low guard low and mid: a sweep goes under a high guard.', draws: 'The mark, high or low.', fills: 'Raised arms, or a crouched block.' }
    }
  },
  failing: {
    'F05:L1': 'pushback_fixed_step_stops_at_wall: expected the fighter to stop at the wall, it ends 0.3 m behind it'
  }
};
