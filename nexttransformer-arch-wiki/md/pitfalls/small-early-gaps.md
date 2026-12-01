# A small gap at 2,000 updates is close to a coin flip

> Symptom: two candidates differ by less than 0.003 BPB at the screening length and one is declared better.

## What happens
Over every pair of published formal runs, the sign of the validation-BPB gap at 2,000 updates was compared with the
sign at the end.

| Gap between two runs | Sign holds at the end, read at 2,000 | read at 8,000 |
|---|---:|---:|
| under 0.001 | 55% (55 pairs) | 65% (43 pairs) |
| 0.001 to 0.003 | 72% (99 pairs) | 78% (98 pairs) |
| 0.003 to 0.005 | 71% (92 pairs) | 89% (91 pairs) |
| 0.005 to 0.010 | 86% (159 pairs) | 95% (209 pairs) |
| over 0.010 | 94% (585 pairs) | 98% (549 pairs) |

50% is a coin flip.

## What to do
- Use a short run to drop candidates that are clearly worse, not to choose among close ones.
- Treat a lead under 0.005 at 2,000 updates as undecided. Confirm it with a longer run, a cooldown reading, or a
  second seed before spending on it.
- Gaps measured at fewer than 500 updates carry almost no ranking information between good models.

## Related

- [Early gaps shrink to about a third](early-gaps-shrink.md)
- [The learning-rate decay reorders close candidates](anneal-reorders.md)
- [Compare against a control at the same update](../recipes/paired-comparison.md)
- [Proxy fidelity](../tables/proxy-fidelity.md)
