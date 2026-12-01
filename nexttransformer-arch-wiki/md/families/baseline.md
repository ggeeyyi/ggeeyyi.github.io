# Family: baseline

1 methods, 1 with an audited final result. Best: [Dense Baseline](../reference/dense_full.md) at 0.6645 BPB (rank 17) and CORE 33.10.

- **Start:** on average 0.0 ranks worse at the end than at update 2,000.
- **Decay gain:** 0.1053 to 0.1053 BPB (all runs: mean 0.1055).

## Members

| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [Dense Baseline](../reference/dense_full.md) | 0.6645 | +0.0000 | 33.10 | +0.00 | 0.8125 | 17 → 17 | 1.36 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

## Design patterns that draw on this family

- [Attention output gates](../patterns/attention-output-gates.md)
- [Hybrid stacks (linear blocks plus attention blocks)](../patterns/hybrid-stacks.md)
- [Key and value compression (GQA, MQA, MLA)](../patterns/kv-compression.md)
- [Linear state mixers](../patterns/linear-state-mixers.md)
- [Local convolution mixing (Canon layers, ShortConv)](../patterns/local-convolution-mixing.md)
- [Sparse attention](../patterns/sparse-attention.md)
- [Weight sharing and loops](../patterns/weight-sharing-loops.md)
