# Index

## Tools

The wiki and the cost checks as callable tools, with the gates of the cohort.

- [Tools](tools.md)

## Design patterns

What has been built, with its evidence and what is untried.

- [Attention output gates](patterns/attention-output-gates.md) — explored, no BPB gain
- [Depth attention residual](patterns/depth-attention-residual.md) — heavily explored
- [Depth and width reallocation](patterns/depth-width-reallocation.md) — open (confounded)
- [Hashed n-gram memory](patterns/hashed-ngram-memory.md) — heavily explored
- [Hybrid stacks (linear blocks plus attention blocks)](patterns/hybrid-stacks.md) — explored on the standard trunk only
- [Key and value compression (GQA, MQA, MLA)](patterns/kv-compression.md) — explored, behind on BPB
- [Linear state mixers](patterns/linear-state-mixers.md) — explored on the standard trunk only
- [Local convolution mixing (Canon layers, ShortConv)](patterns/local-convolution-mixing.md) — explored
- [Multi-stream residual (hyper-connections)](patterns/multi-stream-residual.md) — explored
- [Sparse attention](patterns/sparse-attention.md) — explored on the standard trunk only
- [Weight sharing and loops](patterns/weight-sharing-loops.md) — explored, behind on BPB

## Pitfalls

Ways a research reading or the protocol misleads.

- [The learning-rate decay reorders close candidates](pitfalls/anneal-reorders.md)
- [Validation BPB and CORE can disagree](pitfalls/bpb-core-divergence.md)
- [Decode FLOPs do not rank methods](pitfalls/decode-flops-do-not-rank.md)
- [Early gaps shrink to about a third](pitfalls/early-gaps-shrink.md)
- [Equal FLOPs is not equal time](pitfalls/equal-flops-unequal-time.md)
- [Lookup tables are free parameters](pitfalls/free-lookup-parameters.md)
- [An operator the ledger cannot charge fails the cost audit](pitfalls/ledger-coverage.md)
- [The optimizer group of a new parameter depends on its name and shape](pitfalls/optimizer-groups.md)
- [A small gap at 2,000 updates is close to a coin flip](pitfalls/small-early-gaps.md)

## Recipes

How to do a recurring step under this protocol.

- [Calibrate a design to the cost anchor](recipes/calibrate-to-the-cost-anchor.md)
- [Start as the parent](recipes/identity-initialisation.md)
- [Compare against a control at the same update](recipes/paired-comparison.md)
- [Add a lookup table](recipes/register-a-lookup-table.md)
- [Route without uncovered operators](recipes/routing-without-sort.md)

## Literature

Papers not implemented here, by area. Claims are the papers' own and untested under this protocol.

- [Literature: attention over depth and dense connections](literature/depth-attention.md) — 9 papers not implemented here
- [Literature: hybrid stacks, ratio and placement](literature/hybrid-stacks.md) — 13 entries, 11 not implemented here
- [Literature: hyper-connections after mHC](literature/hyper-connections.md) — 11 entries, 9 not implemented here
- [Literature: linear state mixers after Gated DeltaNet and KDA](literature/linear-state-mixers.md) — 13 papers, none implemented here
- [Literature: looped and weight-shared models](literature/looped.md) — 11 papers, none implemented here
- [Literature: trainable sparse attention](literature/sparse-attention.md) — 12 entries, 10 not implemented here

## Tables

Numbers to cite. Generated from the run records.

- [Anchors](tables/anchors.md)
- [Complexity and static cost](tables/complexity.md)
- [Measured decode cost](tables/decode.md)
- [Efficiency of every leaderboard method](tables/efficiency.md)
- [Hardware capability](tables/hardware-capability.md)
- [Inference cost](tables/inference.md)
- [Kernel ceiling](tables/kernel-ceiling.md)
- [Landscape](tables/landscape.md)
- [Measured training cost](tables/measured.md)
- [Protocol constants](tables/protocol.md)
- [Proxy fidelity](tables/proxy-fidelity.md)
- [Reference hardware](tables/reference-hardware.md)

## Families

One page per architecture family.

- [Family: baseline](families/baseline.md)
- [Family: hybrid](families/hybrid.md)
- [Family: linear](families/linear.md)
- [Family: looped](families/looped.md)
- [Family: others](families/others.md)
- [Family: residual](families/residual.md)
- [Family: sparse](families/sparse.md)

## Logs

Negative results, open questions, research sessions.

- [What this wiki covers and what it does not](log/coverage.md)
- [Tried and not better](log/negative-results.md)
- [Open questions and empty cells](log/open-questions.md)
- [Research sessions](log/research-sessions.md)

## Reference implementations

50 published methods, one page each, in `reference/`. Start from [the landscape](tables/landscape.md).
