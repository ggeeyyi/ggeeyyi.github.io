# The learning-rate decay reorders close candidates

> Symptom: a ranking made while the learning rate is constant is taken as final.

## What happens
The formal schedule holds the learning rate for 16,406 updates and then decays it. The BPB gained during the decay
differs by method: its standard deviation over the 15 best runs is 0.0016, and the spread of their final
BPB is only 0.0029. Even a reading at 16,000 updates orders close pairs correctly in
72% of cases.

## Slow and fast starters
- Linear mixers, sparse attention with learned selection, and loops start slowly against an attention control.
- Lookup memories and anything that speeds up early learning start fast.

## What to do
- Compare a candidate with a control of its own family where one exists.
- Prefer a reading taken after a decay, however short, for the final choice.

## Related

- [A small gap at 2,000 updates is close to a coin flip](small-early-gaps.md)
- [Linear state mixers](../patterns/linear-state-mixers.md)
- [Sparse attention](../patterns/sparse-attention.md)
- [Weight sharing and loops](../patterns/weight-sharing-loops.md)
