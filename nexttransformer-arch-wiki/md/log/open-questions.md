# Open questions and empty cells

Ordered by how little evidence exists, not by expected gain.

1. **Mixer family on the best trunk.** No linear, hybrid or sparse mixer has been trained with depth attention and
   Canon layers. The best hybrid (0.6620) and the trunk change (0.0110 over its control) are independent axes. Two
   papers combine a hybrid with a residual-wiring change and report small or no gain, in other settings.
2. **What made Hydra work.** Depth reallocation, the memory, or reading the memory as a depth source. Three single
   changes separate them.
3. **Seed noise.** Every formal run uses seed 42. No two runs of one method exist.
4. **A reading after a short decay.** Whether a cooldown of a few hundred updates from a 2,000-update checkpoint
   ranks close candidates better than the constant-rate reading is untested.
5. **Hashed memory outside AttnRes-Canon.** Whether the BPB gain and the CORE loss repeat on another trunk.
6. **Slow starters under a family control.** Linear and sparse candidates have only been screened against attention
   controls.

## Related

- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)
- [Depth attention residual](../patterns/depth-attention-residual.md)
- [Depth and width reallocation](../patterns/depth-width-reallocation.md)
