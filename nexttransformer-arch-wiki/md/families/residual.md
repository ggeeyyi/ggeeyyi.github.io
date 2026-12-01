# Family: residual

9 methods, 8 with an audited final result. Best: [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) at 0.6552 BPB (rank 2) and CORE 35.51.

- **Start:** on average 2.2 ranks better at the end than at update 2,000.
- **Decay gain:** 0.1001 to 0.1051 BPB (all runs: mean 0.1055).

## Members

| Method | Final BPB | vs Dense | CORE | vs Dense | BPB at 2,000 | Rank at 2,000 → final | Parameters |
|---|---:|---:|---:|---:|---:|---:|---:|
| [N-gram AttnRes-Canon](../reference/ngram_canon_attnres.md) | 0.6552 | −0.0092 | 35.51 | +2.42 | 0.8011 | 1 → 2 | 1.85 B |
| [AttnRes-Canon](../reference/attnres_full_canon_abcd.md) | 0.6578 | −0.0067 | 35.99 | +2.90 | 0.8069 | 4 → 3 | 1.36 B |
| [MSAR](../reference/msar.md) | 0.6583 | −0.0062 | 36.75 | +3.65 | 0.8101 | 8 → 5 | 1.36 B |
| [Manifold-Constrained Hyper-Connections · mHC](../reference/mhc.md) | 0.6589 | −0.0056 | 35.33 | +2.23 | 0.8103 | 10 → 6 | 1.35 B |
| [SimpleHC](../reference/simplehc.md) | 0.6601 | −0.0044 | 35.11 | +2.02 | 0.8086 | 6 → 7 | 1.36 B |
| [Block Attention Residuals · AttnRes](../reference/attnres.md) | 0.6602 | −0.0042 | 34.00 | +0.90 | 0.8107 | 11 → 8 | 1.36 B |
| [Hyper-Connections · HC](../reference/hc.md) | 0.6617 | −0.0028 | 35.09 | +2.00 | 0.8126 | 18 → 9 | 1.36 B |
| [Standard Residual](../reference/residual_standard.md) | 0.6712 | +0.0068 | 31.95 | −1.14 | 0.8234 | 31 → 31 | 1.36 B |

Ranks are among the 45 audited runs; 1 is best. Lower BPB and higher CORE are better.

Without an audited final: [Block AttnRes with Canon layers A–D](../reference/attnres_canon_abcd.md).

## Design patterns that draw on this family

- [Attention output gates](../patterns/attention-output-gates.md)
- [Depth attention residual](../patterns/depth-attention-residual.md)
- [Depth and width reallocation](../patterns/depth-width-reallocation.md)
- [Hashed n-gram memory](../patterns/hashed-ngram-memory.md)
- [Local convolution mixing (Canon layers, ShortConv)](../patterns/local-convolution-mixing.md)
- [Multi-stream residual (hyper-connections)](../patterns/multi-stream-residual.md)
