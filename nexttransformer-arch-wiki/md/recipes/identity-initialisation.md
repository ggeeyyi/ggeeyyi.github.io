# Start as the parent

> Use when: adding a module to a known model.

Initialise the addition so that the model computes exactly its parent at update 0: a zero-initialised output
projection, zero pseudo-queries, or a convolution whose kernel is the identity. Published examples: the AttnRes
pseudo-queries, the projection of Hydra's memory, every addition in N-gram AttnRes-Canon.

Why: the first updates are then shared with the parent, a paired comparison starts from the same function, and a
difference is caused by the addition alone. A sigmoid gate that starts near one half does not have this property.

## Related

- [Compare against a control at the same update](paired-comparison.md)
- [Hashed n-gram memory](../patterns/hashed-ngram-memory.md)
- [Depth attention residual](../patterns/depth-attention-residual.md)
