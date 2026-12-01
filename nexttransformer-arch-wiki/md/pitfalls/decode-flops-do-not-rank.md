# Decode FLOPs do not rank methods

> Symptom: a design is called cheap to serve because its arithmetic per decoded token matches the Dense Baseline.

## What happens
At 2,048 tokens of context, 40 of the 43 traced methods spend between 0.90 and 1.03
of the Dense Baseline's arithmetic on one decoded token. Measured time per token differs by several times. Two other
quantities set it.

- **One row at a time: the number of operators.** On the reference hardware every operator costs about
  5.2 µs to issue, and the arithmetic of one token is finished long before the last one is issued. The
  Dense Baseline takes 10.8 ms per token whatever the context. AttnRes-Canon takes 3.6
  times as long; its one-token forward has 3.7 times the operators.
- **Many rows and a long context: the bytes of cache that are read.** One FLOP of attention over cached tokens costs
  about 12 times one FLOP of other arithmetic, because it is a read. At 64 rows and 8,192 tokens of
  context the Dense Baseline takes 115 ms per token; KDA, with a state of fixed size, is
  5.0 times faster, and DSA, which reads 256 tokens per layer, 3.2 times.

## What to do
- Judge a candidate's decode cost by two static figures from its trace: the operator calls of a one-token forward, and
  the cache read per token with its growth in context. Both are on the [inference cost](../tables/inference.md) page.
- Do not read decode FLOPs as a ranking. They are useful only to catch a design that spends far more arithmetic, such
  as a looped model that runs its layers several times.
- A method that reads a cache through top-k selection or gathers is cheaper in the ledger than on the machine: those
  operators cost no FLOPs. Count their reads separately.
- The figures are for eager execution. A compiled decoder was not measured; see the limits on
  [measured decode cost](../tables/decode.md).

## Related

- [Inference cost](../tables/inference.md)
- [Measured decode cost](../tables/decode.md)
- [Equal FLOPs is not equal time](equal-flops-unequal-time.md)
- [Complexity and static cost](../tables/complexity.md)
