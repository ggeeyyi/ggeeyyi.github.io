/* r2: what the Switch board needs and the recording does not hold. Illustrative, true to the shared game.
   ladder: for every level of every element the four statements of its row in boundary/elements.md
           (what the kernel stores, how it settles, what the white-box draws, what diffusion fills).
   failing: the last output line of a switch's unit test while it fails (verify/unit.json would carry it). */
NG.data.r2 = {
  ladder: {
    E01: {
      L0: { stores: 'One position per unit.', settles: 'A beam hits when its band covers the point; a splash when the point is inside it.', draws: 'A dot.', fills: 'The whole body.' },
      L1: { stores: 'A position and one radius, 0.45 m, fitted to the capsule’s hit rate.', settles: 'A hit when the attack overlaps the circle, from any side.', draws: 'A circle.', fills: 'The body inside it, and its pose.' },
      L2: { stores: 'Two end points along the facing and a radius of 0.35 m.', settles: 'A hit when the attack overlaps the capsule: a shot at the tip can graze.', draws: 'A capsule that turns with the unit.', fills: 'Armour, limbs, the lance or the tube.' }
    },
    E02: {
      L0: { stores: 'A flag: the shield is up.', settles: 'Every hit on a Warden whose shield is up is blocked.', draws: 'A full ring round the Warden.', fills: 'Which way the shield is held.' },
      L1: { stores: 'The facing.', settles: 'Blocked when the hit comes from the front half, 90° to either side.', draws: 'A half ring.', fills: 'The shield’s curve.' },
      L2: { stores: 'The facing and a span of 120°.', settles: 'Blocked when the hit comes from within 60° of the facing: a flank gets through.', draws: 'An arc of 120° at 0.9 m.', fills: 'A broad curved shield, the spark of a block.' }
    },
    E03: {
      L0: { stores: 'The beam’s path as a line.', settles: 'It hits what the line crosses.', draws: 'A hairline.', fills: 'The beam’s thickness and glow.' },
      L1: { stores: 'The path and a width of 0.4 m.', settles: 'It hits what the band overlaps: a graze at the edge counts.', draws: 'A band 0.4 m wide.', fills: 'The glow, the flare at the muzzle.' }
    },
    E04: {
      L0: { stores: 'Nothing in flight.', settles: 'The splash lands in the tick of the shot.', draws: 'The landing ring, for one tick.', fills: 'The launch and an arc after the fact.' },
      L1: { stores: 'A landing point and an impact tick 30 ticks later (1.0 s, fitted to the mean flight).', settles: 'The splash lands 1.0 s after the shot, on whoever stands there then.', draws: 'The ring and a shell on its way.', fills: 'The height of the arc, smoke.' },
      L2: { stores: 'A landing point and an impact tick from the range: 0.25 s plus 0.12 s a metre.', settles: 'It lands when the flight ends: a unit that leaves the ring in time is missed.', draws: 'The ring and the shell at its place along the path.', fills: 'The arc, the trail, the crater.' }
    },
    E05: {
      L0: { stores: 'A cooldown only.', settles: 'A strike lands in the tick it is ordered.', draws: 'The action’s label for one tick.', fills: 'The whole swing.' },
      L1: { stores: 'A wind-up and one active window (ticks 9 to 14, fitted).', settles: 'It lands if the target is in reach at any tick of the window.', draws: 'The label: wind-up, then active.', fills: 'The swing between the two.' },
      L2: { stores: 'A table of active frames for each attack.', settles: 'Tested at every active frame, with that frame’s reach.', draws: 'The label and the reach of the frame.', fills: 'The weapon’s sweep, motion blur.' }
    },
    E06: {
      L0: { stores: 'A spawn time rounded up to a whole second.', settles: 'The unit appears at the next whole second.', draws: 'A countdown in seconds in the queue.', fills: 'The spawn effect.' },
      L1: { stores: 'A spawn tick.', settles: 'The unit appears at that tick.', draws: 'The countdown in the queue.', fills: 'The spawn effect.' }
    },
    E07: {
      L0: { stores: 'Nothing.', settles: 'A mortar hit only does damage.', draws: 'Nothing.', fills: 'A stagger on the spot.' },
      L1: { stores: 'One displacement, 1.5 m, fitted.', settles: 'A hit unit is moved 1.5 m away from the impact in one tick and stops at a wall.', draws: 'The unit at its new place.', fills: 'The slide between the two places.' },
      L2: { stores: 'A velocity for each unit and a friction.', settles: 'The hit adds an impulse; the unit slides and slows over several ticks, and can leave the high ground.', draws: 'The unit’s place at each tick.', fills: 'Dust, the stumble.' }
    },
    E08: {
      L0: { stores: 'Nothing.', settles: 'Units pass through each other.', draws: 'Shapes that may overlap.', fills: 'Bodies that avoid each other.' },
      L1: { stores: 'A collision radius for each unit.', settles: 'Overlapping circles are pushed apart each tick: a body can block a path.', draws: 'Shapes that never overlap.', fills: 'Shoving, footwork.' }
    },
    E09: {
      L0: { stores: 'The facing.', settles: 'A unit faces its target in the tick it chooses it.', draws: 'The facing mark.', fills: 'The turn itself.' },
      L1: { stores: 'The facing and a turn rate, in degrees a tick.', settles: 'The facing moves toward the target by at most that much a tick; the attack waits for it.', draws: 'The facing mark as it turns.', fills: 'The body’s turn.' }
    },
    E10: {
      L0: { stores: 'Nothing.', settles: 'Beams, sight and movement ignore walls.', draws: 'Nothing.', fills: 'Walls as scenery.' },
      L1: { stores: 'The blocked cells of a 1 m grid.', settles: 'A beam or a line of sight stops at a blocked cell.', draws: 'Filled cells.', fills: 'The wall’s true outline.' },
      L2: { stores: 'Segments, 0.5 m thick.', settles: 'An exact crossing with the segment: a beam can pass a wall’s end.', draws: 'The segments.', fills: 'Stone blocks, wear.' }
    },
    E11: {
      L0: { stores: 'Nothing.', settles: 'Range is the same everywhere.', draws: 'Nothing.', fills: 'The terrace as scenery.' },
      L1: { stores: 'Polygons with a range bonus of 2 m.', settles: 'A unit that stands inside shoots 2 m farther.', draws: 'The polygon.', fills: 'The height, the ramp, shadows.' }
    },
    E12: {
      L0: { stores: 'The prism’s place.', settles: 'A beam goes straight through.', draws: 'The prism and a straight beam.', fills: 'The crystal’s shimmer.' },
      L1: { stores: 'The prism’s place and a turn of 30°.', settles: 'A beam that enters turns 30° and goes on to the end of its range.', draws: 'The bent path.', fills: 'The crystal, the split light.' }
    },
    E13: {
      L0: { stores: 'Nothing.', settles: 'Both sides see everything.', draws: 'No fog.', fills: 'Nothing.' },
      L1: { stores: 'A vision radius of 9 m for each unit.', settles: 'An enemy is seen within 9 m of any own unit, also through a wall.', draws: 'Circles of 9 m.', fills: 'The dark beyond them.' },
      L2: { stores: 'The radius and the wall segments.', settles: 'Seen within 9 m and with a clear line past the walls.', draws: 'The circles, cut by the walls.', fills: 'Soft edges, what was seen before.' }
    },
    E14: {
      L0: { stores: 'Nothing.', settles: 'A dead unit is gone in the tick it dies.', draws: 'Nothing.', fills: 'The fall.' },
      L1: { stores: 'A corpse for 15 ticks.', settles: 'It blocks movement and beams until it is gone.', draws: 'A circle with the ticks left.', fills: 'The fall, the body.' }
    }
  },
  failing: {
    'E07:L1': 'knockback_fixed_stops_at_wall: expected the unit to stop at the wall, it ends 0.6 m inside it'
  }
};
