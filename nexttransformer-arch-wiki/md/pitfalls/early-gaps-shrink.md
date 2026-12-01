# Early gaps shrink to about a third

> Symptom: a lead at 2,000 updates is read as the lead at the end.

## What happens
Across all pairs of published runs, the final gap regressed on the gap at 2,000 updates has slope 0.32:
on average about a third of an early gap is left at update 46,875. The loss scale itself contracts during training,
so this is the normal case and not a sign that a particular mechanism fades.

## Evidence
- N-gram AttnRes-Canon led by 0.0070 at 2,048 updates and by 0.0025 at the end, a ratio of 0.36.
- Hydra led by 0.0018 at 2,000 and by 0.0028 at the end. Its gap grew, which is the unusual case.

## What to do
- To beat a reference by 0.001 at the end, plan for a lead near 0.003 at 2,000 updates.
- A lead that grows between two rungs is worth more than its size.

## Related

- [A small gap at 2,000 updates is close to a coin flip](small-early-gaps.md)
- [Proxy fidelity](../tables/proxy-fidelity.md)
