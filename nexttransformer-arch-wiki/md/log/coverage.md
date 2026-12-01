# What this wiki covers and what it does not

The wiki has two layers. The first is generated from this repository's records and is complete for them. The second
is a reading of papers that are not implemented here; it is partial and grows by area.

| Area | From this repository's records | Literature layer |
|---|---|---|
| Depth attention and dense connections | 4 methods and 3 Arena entries | 9 papers |
| Multi-stream residual (hyper-connections) | 3 Dense methods, 4 MoE-track methods | 9 papers |
| Looped and weight-shared models | 8 methods, 5 with an audited final | 11 papers |
| Local convolution mixing | 3 methods | none yet |
| Hashed n-gram memory | 2 methods | none yet |
| Linear state mixers | 7 methods | 13 papers |
| Hybrid stacks | 7 methods | 11 papers |
| Sparse attention | 5 methods | 10 papers |
| Key and value compression, positions, gates | 9 methods | none yet |

## Not covered at all
- The MoE track beyond its residual comparison: routing, expert design, and its own protocol and metrics.
- The scaling track (`configs/scaling`).
- Configuration variants that have no method card: `elu_norm`, `elu_linear`, `kda_no_ve`, `mha_no_ve`, `mla_nope`.
- Feed-forward, activation and normalisation designs, tokenisation, and anything on the optimizer side, which the
  protocol fixes.
- The three historical native-track looped runs have reference pages but no audited final result.

## How the literature layer was written
From each paper's abstract and, where the abstract did not describe the method, its method and result sections.
Nothing in it has been reproduced. It is a list of what to test, with the nearest control in this repository.

## Related

- [Open questions and empty cells](open-questions.md)
- [Literature: looped and weight-shared models](../literature/looped.md)
- [Literature: hyper-connections after mHC](../literature/hyper-connections.md)
- [Literature: attention over depth and dense connections](../literature/depth-attention.md)
- [Literature: linear state mixers after Gated DeltaNet and KDA](../literature/linear-state-mixers.md)
- [Literature: hybrid stacks, ratio and placement](../literature/hybrid-stacks.md)
- [Literature: trainable sparse attention](../literature/sparse-attention.md)
