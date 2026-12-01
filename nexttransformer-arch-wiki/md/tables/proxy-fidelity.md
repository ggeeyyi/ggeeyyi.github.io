# Proxy fidelity

How well a short reading predicts the end, measured on the 45 audited formal runs. The published curves follow the formal schedule, whose learning rate is constant until update 16,406, so a prefix of a formal run is what a research run of that length sees.

## Reading the value at update K

| Read at update | Rank correlation with the final BPB | All pairs ordered correctly | Close pairs (final gap under 0.003) | Pairs among the 15 best |
|---:|---:|---:|---:|---:|
| 500 | 0.68 | 74% | 55% | 65% |
| 1,000 | 0.83 | 82% | 59% | 73% |
| 2,000 | 0.88 | 86% | 64% | 84% |
| 4,000 | 0.90 | 89% | 71% | 86% |
| 8,000 | 0.96 | 93% | 78% | 90% |
| 16,000 | 0.95 | 91% | 72% | 88% |

## When a gap can be trusted

| Gap between two runs | Sign holds at the end, read at 2,000 | read at 8,000 |
|---|---:|---:|
| under 0.001 | 55% (55 pairs) | 65% (43 pairs) |
| 0.001 to 0.003 | 72% (99 pairs) | 78% (98 pairs) |
| 0.003 to 0.005 | 71% (92 pairs) | 89% (91 pairs) |
| 0.005 to 0.010 | 86% (159 pairs) | 95% (209 pairs) |
| over 0.010 | 94% (585 pairs) | 98% (549 pairs) |

50% is a coin flip.

## Other facts

- Final gap regressed on the gap at 2,000 updates: slope 0.32. About a third of an early gap remains.
- The decay phase lowers BPB by 0.1055 on average. Its standard deviation is 0.0112 over all runs and 0.0016 over the 15 best, whose final BPB has a standard deviation of 0.0029.
- Rank correlation of final BPB with final CORE: 0.88. Of BPB at 2,000 with final CORE: 0.93.
- Adding the recent slope of the curve, smoothing over three points, or extrapolating a log-linear fit did not rank close pairs better than the plain value at K.
- Not measured: variation across seeds, and readings taken after a short decay.
